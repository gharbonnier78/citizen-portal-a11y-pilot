import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { CATALOGUE } from '../support/explain.js';

// Garde-fous du catalogue d'explications : il ne doit ni dériver d'axe-core,
// ni laisser sans explication un défaut connu du pilote.
const require = createRequire(import.meta.url);
const axe = require('axe-core');
const axeRules = new Set(axe.getRules().map((r) => r.ruleId));
const FIELDS = ['titre', 'probleme', 'gene', 'correction', 'wcag', 'rgaa'];

test('chaque entrée du catalogue correspond à une règle axe-core existante', () => {
  const unknown = Object.keys(CATALOGUE.regles).filter((r) => !axeRules.has(r));
  expect(unknown, `Règles du catalogue absentes d'axe-core ${axe.version}`).toEqual([]);
});

test('chaque entrée du catalogue est complète', () => {
  const incomplete = Object.entries(CATALOGUE.regles)
    .filter(([, c]) => FIELDS.some((f) => !c[f] || (Array.isArray(c[f]) && !c[f].length)))
    .map(([r]) => r);
  expect(incomplete).toEqual([]);
});

test('chaque défaut de la référence initiale et chaque exception sont expliqués', () => {
  const dir = path.resolve(import.meta.dirname, '..', '..', 'a11y');
  const used = new Set();
  for (const f of readdirSync(path.join(dir, 'baseline'))) {
    for (const x of JSON.parse(readFileSync(path.join(dir, 'baseline', f), 'utf8')).findings) used.add(x.rule);
  }
  for (const e of JSON.parse(readFileSync(path.join(dir, 'exclusions.json'), 'utf8')).exclusions) used.add(e.rule);
  expect([...used].filter((r) => !CATALOGUE.regles[r])).toEqual([]);
});
