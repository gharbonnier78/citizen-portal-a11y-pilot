import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { parse, TYPE } from '@formatjs/icu-messageformat-parser';
import { loadCatalog, REAL_LOCALES, LOCALES, localeInfo } from '../../i18n/lib/catalog.js';
import { r } from '../support/i18n.js';

// Guard rails of the translation tables and of the rule explanations: they must not
// drift from axe-core, nor leave a known defect unexplained, nor let a language fall
// behind the reference language (no half-translated output).
const require = createRequire(import.meta.url);
const axe = require('axe-core');
const axeRules = new Set(axe.getRules().map((x) => x.ruleId));
const FIELDS = ['title', 'problem', 'affected', 'fix', 'wcag', 'rgaa'];
const SOURCE = LOCALES.source;
const ROOT = path.resolve(import.meta.dirname, '..', '..');

/** Flattens a (possibly nested) catalogue into { "path.to[0].leaf": "message" }; arrays keep their length in the path set. */
function flat(obj, prefix = '', out = {}) {
  if (Array.isArray(obj)) { out[`${prefix}[]`] = `#${obj.length}`; obj.forEach((v, i) => flat(v, `${prefix}[${i}]`, out)); }
  else if (obj && typeof obj === 'object') Object.entries(obj).forEach(([k, v]) => { if (k !== '$comment') flat(v, prefix ? `${prefix}.${k}` : k, out); });
  else out[prefix] = obj;
  return out;
}
const isMessage = (k, v) => typeof v === 'string' && !k.endsWith('[]');

/** Arguments and plural selectors used by an ICU message. */
function icuShape(message) {
  const args = new Set(); const plurals = [];
  const walk = (nodes) => nodes.forEach((n) => {
    if (n.type === TYPE.argument || n.type === TYPE.number || n.type === TYPE.date) args.add(n.value);
    if (n.type === TYPE.plural) { args.add(n.value); plurals.push(n); Object.values(n.options).forEach((o) => walk(o.value)); }
    if (n.type === TYPE.select) { args.add(n.value); Object.values(n.options).forEach((o) => walk(o.value)); }
    if (n.type === TYPE.tag) { args.add(`<${n.value}>`); walk(n.children); }
  });
  walk(parse(message));
  return { args: [...args].sort(), plurals };
}

for (const domain of ['site', 'report', 'deck']) {
  if (!existsSync(path.join(ROOT, 'i18n', domain, `${SOURCE}.json`))) continue;
  const source = flat(loadCatalog(domain, SOURCE));

  test(r('unit.parity', { domain }), () => {
    for (const locale of REAL_LOCALES) {
      const cat = flat(loadCatalog(domain, locale));
      const keys = Object.keys(cat);
      // Arrays must have the same length in every language (same number of rows, bullets, slides…).
      const lengths = Object.keys(source).filter((k) => k.endsWith('[]') && cat[k] !== source[k]);
      expect({ locale, lengths }).toEqual({ locale, lengths: [] });
      expect({ locale, missing: Object.keys(source).filter((k) => !keys.includes(k)), extra: keys.filter((k) => !(k in source)) })
        .toEqual({ locale, missing: [], extra: [] });
    }
  });

  test(r('unit.icu', { domain }), () => {
    const problems = [];
    for (const locale of REAL_LOCALES) {
      const cat = flat(loadCatalog(domain, locale));
      for (const [key, msg] of Object.entries(cat)) {
        if (!isMessage(key, msg)) continue;
        try {
          const a = icuShape(msg).args.join(','); const b = icuShape(source[key]).args.join(',');
          if (a !== b) problems.push(`${locale} ${key}: {${a}} ≠ {${b}}`);
        } catch (e) { problems.push(`${locale} ${key}: ${e.message}`); }
      }
    }
    expect(problems).toEqual([]);
  });

  test(r('unit.plurals', { domain }), () => {
    const problems = [];
    for (const locale of REAL_LOCALES) {
      const optional = localeInfo(locale).pluralOptional ?? [];
      const required = new Intl.PluralRules(localeInfo(locale).intl).resolvedOptions().pluralCategories.filter((c) => !optional.includes(c));
      for (const [key, msg] of Object.entries(flat(loadCatalog(domain, locale)))) {
        if (!isMessage(key, msg)) continue;
        for (const p of icuShape(msg).plurals) {
          const missing = required.filter((c) => !(c in p.options));
          if (missing.length) problems.push(`${locale} ${key}: ${missing.join(', ')}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
}

test(r('unit.rulesParity'), () => {
  const ref = loadCatalog('rules', SOURCE);
  for (const locale of REAL_LOCALES) {
    const cat = loadCatalog('rules', locale);
    expect({ locale, rules: Object.keys(cat.rules).sort(), severity: Object.keys(cat.severity).sort() })
      .toEqual({ locale, rules: Object.keys(ref.rules).sort(), severity: Object.keys(ref.severity).sort() });
  }
});

test(r('unit.axeRules'), () => {
  const unknown = Object.keys(loadCatalog('rules', SOURCE).rules).filter((x) => !axeRules.has(x));
  expect(unknown, `axe-core ${axe.version}`).toEqual([]);
});

test(r('unit.complete'), () => {
  const incomplete = [];
  for (const locale of REAL_LOCALES) {
    for (const [rule, c] of Object.entries(loadCatalog('rules', locale).rules)) {
      if (FIELDS.some((f) => !c[f] || (Array.isArray(c[f]) && !c[f].length))) incomplete.push(`${locale}/${rule}`);
    }
  }
  expect(incomplete).toEqual([]);
});

test(r('unit.baseline'), () => {
  const dir = path.join(ROOT, 'a11y');
  const used = new Set();
  for (const locale of readdirSync(path.join(dir, 'baseline'))) {
    for (const f of readdirSync(path.join(dir, 'baseline', locale))) {
      for (const x of JSON.parse(readFileSync(path.join(dir, 'baseline', locale, f), 'utf8')).findings) used.add(x.rule);
    }
  }
  const { exclusions } = JSON.parse(readFileSync(path.join(dir, 'exclusions.json'), 'utf8'));
  for (const e of exclusions) {
    used.add(e.rule);
    expect(Object.keys(e.reason).sort(), `${e.id}.reason`).toEqual([...REAL_LOCALES].sort());
  }
  for (const locale of REAL_LOCALES) {
    expect([...used].filter((x) => !loadCatalog('rules', locale).rules[x]), locale).toEqual([]);
  }
});
