// Vérification d'accessibilité d'une ÉTAPE de parcours.
//  1. contrôle que le niveau déclaré par la page (data-a11y-level) est celui testé ;
//  2. exécute axe-core avec les règles du niveau visé ;
//  3. retire les exclusions justifiées (et échoue si l'une a expiré) ;
//  4. compare à la référence initiale : seules les NOUVELLES violations font échouer ;
//  5. joint au rapport Allure : synthèse lisible, capture annotée, JSON brut axe.
// En mode A11Y_UPDATE_BASELINE=1, la référence de l'étape est réécrite.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import * as allure from 'allure-js-commons';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { LEVEL_TAGS } from '../../a11y/levels.js';
import { CATALOGUE, locate, zoomShot, fiche, ficheTexte, ficheMarkdown } from './explain.js';

const ROOT = path.resolve(import.meta.dirname, '..', '..');
const BASELINE_DIR = path.join(ROOT, 'a11y', 'baseline');
const { exclusions } = JSON.parse(readFileSync(path.join(ROOT, 'a11y', 'exclusions.json'), 'utf8'));
const UPDATE = process.env.A11Y_UPDATE_BASELINE === '1';
// Date de référence pour l'expiration des exclusions (surchargeable pour rejouer un run passé).
const TODAY = process.env.A11Y_TODAY ?? new Date().toISOString().slice(0, 10);

const fingerprint = (f) => `${f.rule} :: ${f.target}`;
const wcagOf = (tags) => tags.filter((t) => /^wcag\d{3,4}$/.test(t)).map((t) => t.replace(/^wcag(\d)(\d)(\d+)$/, '$1.$2.$3')).join(', ');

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

function readBaseline(stepId) {
  const file = path.join(BASELINE_DIR, `${stepId}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { findings: [] };
}

function table(rows) {
  if (!rows.length) return '_Aucune._\n';
  const titre = (r) => CATALOGUE.regles[r.rule]?.titre ?? r.help;
  return ['| Problème | Gravité | WCAG | Règle axe · élément |', '|---|---|---|---|',
    ...rows.map((r) => `| ${titre(r)} | ${(CATALOGUE.gravite[r.impact] ?? r.impact).split(' — ')[0]} | ${r.wcag || '—'} | [${r.rule}](${r.helpUrl}) · \`${r.target.replace(/\|/g, '\\|')}\` |`)].join('\n') + '\n';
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
 * @param {{ stepId: string, level: 'A'|'AA'|'AAA', name?: string }} opts
 */
export async function checkA11y(page, { stepId, level, name }) {
  return test.step(`Accessibilité WCAG ${level} — ${name ?? stepId}`, async () => {
    // Laisse le rendu et les annonces se stabiliser.
    await page.waitForLoadState('networkidle');

    const declared = await page.locator('[data-a11y-level]').first().getAttribute('data-a11y-level').catch(() => null);
    if (declared) expect(declared, `[A11Y-LEVEL] La page déclare ${declared}, l'étape « ${stepId} » teste ${level}`).toBe(level);

    const results = await new AxeBuilder({ page }).withTags(LEVEL_TAGS[level]).analyze();
    const all = flatten(results.violations);

    // Exclusions justifiées
    const applicable = exclusions.filter((e) => !e.steps || e.steps.includes(stepId));
    const expired = applicable.filter((e) => e.expires < TODAY);
    // Correspondance vérifiée dans le DOM : l'élément en échec doit être (ou être dans) le sélecteur exclu.
    const matches = await page.evaluate(({ items, rules }) => items.map((f) => {
      const el = document.querySelector(f.target.split(' >> ')[0]);
      return rules.filter((e) => e.rule === f.rule && el && (el.matches(e.selector) || el.closest(e.selector))).map((e) => e.id);
    }), { items: all, rules: applicable.filter((e) => e.expires >= TODAY) });
    const excluded = all.filter((_f, i) => matches[i].length);
    const findings = all.filter((_f, i) => !matches[i].length);

    // Référence initiale
    const baseline = readBaseline(stepId);
    const known = new Set(baseline.findings.map(fingerprint));
    const current = new Set(findings.map(fingerprint));
    const newOnes = findings.filter((f) => !known.has(fingerprint(f)));
    const fixed = baseline.findings.filter((f) => !current.has(fingerprint(f)));
    const tolerated = findings.filter((f) => known.has(fingerprint(f)));

    await allure.label('wcag_level', level);
    await allure.tag(`WCAG-${level}`);
    await allure.parameter(`axe ${stepId}`, `${results.passes.length} règles OK · ${findings.length} violation(s) · ${newOnes.length} nouvelle(s)`);

    // Fiches lisibles pour les nouvelles violations (repère humain + capture zoomée).
    const fiches = [];
    for (const [i, f] of newOnes.entries()) {
      const where = await locate(page, f.target);
      const x = fiche(f, where);
      fiches.push(x);
      const zoom = await zoomShot(page, f.target, where?.box);
      if (zoom) await test.info().attach(`a11y-${stepId}-defaut-${i + 1}-${f.rule}.png`, { body: zoom, contentType: 'image/png' });
    }
    // Points « à vérifier manuellement » : expliqués avec le même catalogue.
    const toReview = flatten(results.incomplete);
    const reviewFiches = [];
    for (const f of toReview) reviewFiches.push(fiche(f, await locate(page, f.target)));

    const md = [
      `# ${name ?? stepId} — WCAG ${level}`,
      `URL : \`${new URL(page.url()).pathname}\` · axe-core ${results.testEngine.version} · tags : ${LEVEL_TAGS[level].join(', ')}`,
      `Règles réussies : **${results.passes.length}** · non applicables : ${results.inapplicable.length} · à vérifier manuellement : **${toReview.length}**`,
      `\n## Nouveaux défauts (bloquants) : ${newOnes.length}\n`,
      ...(fiches.length ? fiches.map((x, i) => ficheMarkdown(x, i + 1)) : ['_Aucun._\n']),
      `\n## Défauts connus tolérés (référence initiale) : ${tolerated.length}\n`, table(tolerated),
      `\n## Corrigés depuis la référence (à retirer avec \`npm run a11y:baseline\`) : ${fixed.length}\n`, table(fixed),
      `\n## Exceptions justifiées appliquées : ${excluded.length}\n`,
      ...applicable.map((e) => `- **${e.id}** — ${CATALOGUE.regles[e.rule]?.titre ?? e.rule} sur \`${e.selector}\` : ${e.reason} (resp. ${e.owner}, ${e.ticket}, expire le ${e.expires})`),
      `\n## À vérifier par un humain (axe n'a pas pu conclure) : ${toReview.length}\n`,
      ...(reviewFiches.length ? reviewFiches.map((x, i) => ficheMarkdown(x, i + 1)) : ['_Aucun._\n']),
    ].join('\n');

    await test.info().attach(`a11y-${stepId}-synthese.md`, { body: md, contentType: 'text/markdown' });
    await test.info().attach(`a11y-${stepId}-capture.png`, { body: await annotatedScreenshot(page, [...findings, ...excluded]), contentType: 'image/png' });
    await test.info().attach(`a11y-${stepId}-axe.json`, { body: JSON.stringify(results, null, 2), contentType: 'application/json' });

    if (UPDATE) {
      mkdirSync(BASELINE_DIR, { recursive: true });
      const out = { step: stepId, level, url: new URL(page.url()).pathname, axe: results.testEngine.version, findings: findings.map(({ summary, ...f }) => f) };
      writeFileSync(path.join(BASELINE_DIR, `${stepId}.json`), JSON.stringify(out, null, 2) + '\n');
      return;
    }

    for (const f of fixed) test.info().annotations.push({ type: 'a11y-fixed', description: `${stepId}: ${fingerprint(f)}` });

    expect(expired.map((e) => `${e.id} (expirée le ${e.expires})`), `[A11Y-EXCLUSION] Exclusion(s) expirée(s) sur « ${stepId} »`).toEqual([]);
    const message = [
      `[A11Y-NEW] ${newOnes.length} nouveau(x) défaut(s) d'accessibilité — ${name ?? stepId} (zone ${level}, ${new URL(page.url()).pathname})`,
      'Ces défauts ne figurent pas dans la référence initiale : ils doivent être corrigés avant fusion.',
      '',
      ...fiches.map((x, i) => ficheTexte(x, i + 1) + '\n'),
      'Capture zoomée de chaque défaut : pièces jointes « a11y-…-defaut-N-….png » du rapport Allure.',
    ].join('\n');
    expect(newOnes.length, message).toBe(0);
  });
}
