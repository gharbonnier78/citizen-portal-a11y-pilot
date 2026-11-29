// Accessibility check of one STEP of a journey.
//  1. checks that the level declared by the page (data-a11y-level) is the one being tested;
//  2. runs axe-core with the rules of the target level;
//  3. removes justified exclusions (and fails if one has expired);
//  4. compares with the initial baseline of the site language: only NEW violations fail;
//  5. attaches to the Allure report: readable summary, annotated screenshot, raw axe JSON.
// With A11Y_UPDATE_BASELINE=1, the baseline of the step is rewritten instead.
// Step identifiers are language-neutral; every visible text comes from i18n/report.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import * as allure from 'allure-js-commons';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { LEVEL_TAGS } from '../../a11y/levels.js';
import { r, rules, REPORT_LOCALE } from './i18n.js';
import { locate, zoomShot, sheet, sheetText, sheetMarkdown } from './explain.js';
import { needsCursiveComplement, addCursiveContrast } from './cursive-contrast.js';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const { exclusions } = JSON.parse(readFileSync(path.join(ROOT, 'a11y', 'exclusions.json'), 'utf8'));
const UPDATE = process.env.A11Y_UPDATE_BASELINE === '1';
// Reference date for exclusion expiry (can be overridden to replay a past run).
const TODAY = process.env.A11Y_TODAY ?? new Date().toISOString().slice(0, 10);

const fingerprint = (f) => `${f.rule} :: ${f.target}`;
const wcagOf = (tags) => tags.filter((t) => /^wcag\d{3,4}$/.test(t)).map((t) => t.replace(/^wcag(\d)(\d)(\d+)$/, '$1.$2.$3')).join(', ');
const baselineFile = (locale, stepId) => path.join(ROOT, 'a11y', 'baseline', locale, `${stepId}.json`);

function flatten(violations) {
  return violations.flatMap((v) => v.nodes.map((n) => ({
    rule: v.id,
    impact: v.impact,
    wcag: wcagOf(v.tags),
    help: v.help,
    helpUrl: v.helpUrl,
    target: n.target.flat().join(' >> '),
    html: n.html.slice(0, 200),
    summary: n.failureSummary,
  }))).sort((a, b) => fingerprint(a).localeCompare(fingerprint(b)));
}

function readBaseline(locale, stepId) {
  const file = baselineFile(locale, stepId);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { findings: [] };
}

const severityShort = (impact) => (rules.severity[impact] ?? impact).split(' — ')[0];
const AXE_VERSION = createRequire(import.meta.url)('axe-core/package.json').version.split('.').slice(0, 2).join('.');
const helpUrl = (rule) => `https://dequeuniversity.com/rules/axe/${AXE_VERSION}/${rule}?application=playwright`;

function table(rows) {
  if (!rows.length) return `${r('md.emptyTable')}\n`;
  const title = (x) => rules.rules[x.rule]?.title ?? x.help ?? x.rule;
  return [r('md.tableHead'), '|---|---|---|---|',
    ...rows.map((x) => `| ${title(x)} | ${severityShort(x.impact)} | ${x.wcag || '—'} | [${x.rule}](${x.helpUrl ?? helpUrl(x.rule)}) · \`${x.target.replace(/\|/g, '\\|')}\` |`)].join('\n') + '\n';
}

async function annotatedScreenshot(page, findings) {
  const targets = findings.map((f) => f.target.split(' >> ')[0]);
  await page.evaluate((sels) => {
    for (const s of sels) {
      for (const el of document.querySelectorAll(s)) {
        el.setAttribute('data-a11y-highlight', '');
        el.style.setProperty('outline', '4px dashed #d6001c', 'important');
        el.style.setProperty('outline-offset', '2px', 'important');
      }
    }
  }, targets);
  const shot = await page.screenshot({ fullPage: true });
  await page.evaluate(() => document.querySelectorAll('[data-a11y-highlight]').forEach((el) => {
    el.removeAttribute('data-a11y-highlight'); el.style.removeProperty('outline'); el.style.removeProperty('outline-offset');
  }));
  return shot;
}

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ stepId: string, level: 'A'|'AA'|'AAA' }} opts  — the step name comes from r(`step.${stepId}`)
 */
export async function checkA11y(page, { stepId, level }) {
  const locale = test.info().project.use.siteLocale;
  const name = r(`step.${stepId}`);
  return test.step(r('a11y.step', { level, name }), async () => {
    // Let rendering and announcements settle.
    await page.waitForLoadState('networkidle');
    const url = new URL(page.url()).pathname;

    const declared = await page.locator('[data-a11y-level]').first().getAttribute('data-a11y-level').catch(() => null);
    if (declared) expect(declared, r('a11y.levelMismatch', { declared, step: stepId, level })).toBe(level);

    const results = await new AxeBuilder({ page }).withTags(LEVEL_TAGS[level]).analyze();
    // Joined scripts (Arabic…): contrast of the text that axe skipped (see cursive-contrast.js).
    const complement = needsCursiveComplement(locale) ? await addCursiveContrast(page, results, locale) : null;
    const all = flatten(results.violations);

    // Justified exclusions, checked against the real DOM: the failing element must be (or be inside) the excluded selector.
    const applicable = exclusions.filter((e) => !e.steps || e.steps.includes(stepId));
    const expired = applicable.filter((e) => e.expires < TODAY);
    const matches = await page.evaluate(({ items, rules: rs }) => items.map((f) => {
      const el = document.querySelector(f.target.split(' >> ')[0]);
      return rs.filter((e) => e.rule === f.rule && el && (el.matches(e.selector) || el.closest(e.selector))).map((e) => e.id);
    }), { items: all, rules: applicable.filter((e) => e.expires >= TODAY) });
    const excluded = all.filter((_f, i) => matches[i].length);
    const findings = all.filter((_f, i) => !matches[i].length);

    // Initial baseline of this language.
    const baseline = readBaseline(locale, stepId);
    const known = new Set(baseline.findings.map(fingerprint));
    const current = new Set(findings.map(fingerprint));
    const newOnes = findings.filter((f) => !known.has(fingerprint(f)));
    const fixed = baseline.findings.filter((f) => !current.has(fingerprint(f)));
    const tolerated = findings.filter((f) => known.has(fingerprint(f)));

    await allure.label('wcag_level', level);
    await allure.tag(`WCAG-${level}`);
    await allure.parameter(`axe ${stepId}`, r('a11y.paramValue', { passes: results.passes.length, violations: findings.length, fresh: newOnes.length }));

    // Readable sheets for new violations (human landmark + zoomed screenshot).
    const sheets = [];
    for (const [i, f] of newOnes.entries()) {
      const where = await locate(page, f.target);
      sheets.push(sheet(f, where));
      const zoom = await zoomShot(page, f.target, where?.box);
      if (zoom) await test.info().attach(`a11y-${stepId}-defect-${i + 1}-${f.rule}.png`, { body: zoom, contentType: 'image/png' });
    }
    // "To review manually" items: explained with the same catalogue.
    const toReview = flatten(results.incomplete);
    const reviewSheets = [];
    for (const f of toReview) reviewSheets.push(sheet(f, await locate(page, f.target)));

    const exceptionTitle = (rule) => rules.rules[rule]?.title ?? rule;
    const md = [
      r('md.header', { name, level }),
      r('md.meta', { url, version: results.testEngine.version, tags: LEVEL_TAGS[level].join(', ') }),
      r('md.counts', { passes: results.passes.length, inapplicable: results.inapplicable.length, review: toReview.length }),
      ...(complement ? [r('md.cursive', complement)] : []),
      `\n${r('md.new', { count: newOnes.length })}\n`,
      ...(sheets.length ? sheets.map((x, i) => sheetMarkdown(x, i + 1)) : [`${r('md.emptyList')}\n`]),
      `\n${r('md.tolerated', { count: tolerated.length })}\n`, table(tolerated),
      `\n${r('md.fixed', { count: fixed.length })}\n`, table(fixed),
      `\n${r('md.exceptions', { count: excluded.length })}\n`,
      ...applicable.map((e) => r('md.exceptionItem', { id: e.id, title: exceptionTitle(e.rule), selector: e.selector, reason: e.reason[REPORT_LOCALE] ?? e.reason.en, owner: e.owner, ticket: e.ticket, expires: e.expires })),
      `\n${r('md.review', { count: toReview.length })}\n`,
      ...(reviewSheets.length ? reviewSheets.map((x, i) => sheetMarkdown(x, i + 1)) : [`${r('md.emptyList')}\n`]),
    ].join('\n');

    await test.info().attach(`a11y-${stepId}-summary.md`, { body: md, contentType: 'text/markdown' });
    await test.info().attach(`a11y-${stepId}-screenshot.png`, { body: await annotatedScreenshot(page, [...findings, ...excluded]), contentType: 'image/png' });
    await test.info().attach(`a11y-${stepId}-axe.json`, { body: JSON.stringify(results, null, 2), contentType: 'application/json' });

    if (UPDATE) {
      // Only language-independent facts are stored: the baseline does not depend on the report language.
      mkdirSync(path.dirname(baselineFile(locale, stepId)), { recursive: true });
      const out = { step: stepId, locale, level, url, axe: results.testEngine.version, findings: findings.map(({ rule, impact, wcag, target, html }) => ({ rule, impact, wcag, target, html })) };
      writeFileSync(baselineFile(locale, stepId), `${JSON.stringify(out, null, 2)}\n`);
      return;
    }

    for (const f of fixed) test.info().annotations.push({ type: 'a11y-fixed', description: `${locale}/${stepId}: ${fingerprint(f)}` });

    expect(expired.map((e) => r('a11y.expiredItem', { id: e.id, date: e.expires })), r('a11y.expired', { count: expired.length, step: stepId })).toEqual([]);
    const message = [
      r('a11y.new.title', { count: newOnes.length, name, level, url }),
      r('a11y.new.intro'),
      '',
      ...sheets.map((x, i) => `${sheetText(x, i + 1)}\n`),
      r('a11y.new.zoom'),
    ].join('\n');
    expect(newOnes.length, message).toBe(0);
  });
}
