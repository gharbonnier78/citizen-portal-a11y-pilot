// Node-side access to the translation tables (tests, reports, scripts, deck generator).
// Strict by design: a missing key or a missing argument throws, so that an
// untranslated text can never slip silently into a report or a slide.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { IntlMessageFormat } from 'intl-messageformat';
import { pseudoData } from './pseudo.js';

export const I18N_DIR = path.resolve(import.meta.dirname, '..');
export const LOCALES = JSON.parse(readFileSync(path.join(I18N_DIR, 'locales.json'), 'utf8'));
export const REAL_LOCALES = Object.keys(LOCALES.locales);
export const ALL_LOCALES = [...REAL_LOCALES, ...Object.keys(LOCALES.pseudo)];

export function localeInfo(locale) {
  const info = LOCALES.locales[locale] ?? LOCALES.pseudo[locale];
  if (!info) throw new Error(`Unknown locale "${locale}". Supported: ${ALL_LOCALES.join(', ')}`);
  return info;
}

const cache = new Map();
/** Raw catalogue (key → ICU message) of a domain: "site", "report" or "deck". */
export function loadCatalog(domain, locale) {
  const id = `${domain}/${locale}`;
  if (!cache.has(id)) {
    const pseudo = LOCALES.pseudo[locale];
    const file = path.join(I18N_DIR, domain, `${pseudo ? pseudo.from : locale}.json`);
    if (!existsSync(file)) throw new Error(`Missing catalogue ${domain}/${locale}.json`);
    const data = JSON.parse(readFileSync(file, 'utf8'));
    cache.set(id, pseudo ? pseudoData(data, /^\$comment$/) : data);
  }
  return cache.get(id);
}

/** Returns t(key, values) for flat ICU catalogues. */
export function translator(domain, locale) {
  const messages = loadCatalog(domain, locale);
  const intl = localeInfo(locale).intl;
  const compiled = new Map();
  const t = (key, values) => {
    const msg = messages[key];
    if (typeof msg !== 'string') throw new Error(`Missing translation "${key}" in ${domain}/${locale}`);
    if (!compiled.has(key)) compiled.set(key, new IntlMessageFormat(msg, intl));
    return compiled.get(key).format(values);
  };
  t.has = (key) => typeof messages[key] === 'string';
  t.locale = locale;
  t.intl = intl;
  return t;
}

/** Locale used for reports and deck text; separate from the language of the site under test. */
export const REPORT_LOCALE = process.env.REPORT_LOCALE || LOCALES.default;
