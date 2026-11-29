// Summary of the accessibility "debt" tracked by the initial baseline, per site language.
// Ratchet dashboard: these totals must only go down. Written in REPORT_LOCALE.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { translator, loadCatalog, REPORT_LOCALE, localeInfo } from '../i18n/lib/catalog.js';

const r = translator('report', REPORT_LOCALE);
const { rules } = loadCatalog('rules', REPORT_LOCALE);
const root = path.resolve(import.meta.dirname, '..', 'a11y');
const { exclusions } = JSON.parse(readFileSync(path.join(root, 'exclusions.json'), 'utf8'));
const title = (rule) => rules[rule]?.title ?? r('summary.untranslated', { rule });
const baselineDir = path.join(root, 'baseline');
const locales = existsSync(baselineDir) ? readdirSync(baselineDir).sort() : [];

const lines = [r('summary.title'), ''];
for (const locale of locales) {
  const dir = path.join(baselineDir, locale);
  const steps = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(dir, f), 'utf8')));
  const total = steps.reduce((n, s) => n + s.findings.length, 0);
  lines.push(
    r('summary.locale', { name: `${localeInfo(locale).name} (${locale})` }), '',
    r('summary.counts', { steps: steps.length, violations: total, exclusions: exclusions.length }), '',
    r('summary.tableHead'), '|---|---|---|---|---|',
    ...steps.sort((a, b) => b.findings.length - a.findings.length || a.step.localeCompare(b.step)).map((s) =>
      `| ${s.step} | ${s.level} | \`${s.url}\` | ${s.findings.length} | ${[...new Set(s.findings.map((f) => title(f.rule)))].join(r('summary.sep')) || '—'} |`),
    '',
  );
}
lines.push(...exclusions.map((e) => r('summary.exception', { id: e.id, title: title(e.rule), reason: e.reason[REPORT_LOCALE] ?? e.reason.en, expires: e.expires })));
console.log(lines.join('\n'));
