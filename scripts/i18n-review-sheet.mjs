// Review sheet for a draft language: every text of the site, the reports, the rule
// explanations, the deck and the mocked data, next to the English reference and the
// French version, with empty columns for the reviewer.
//   node scripts/i18n-review-sheet.mjs ar  →  i18n/review/review-ar.csv (UTF-8, opens in Excel)
// The reviewer fills in "Proposed text" and "Comment"; the corrections are then applied
// to the JSON tables (one pull request), and the unit tests check that nothing is missing.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { loadCatalog, LOCALES, I18N_DIR } from '../i18n/lib/catalog.js';

const LANG = process.argv[2] ?? 'ar';
const SOURCE = LOCALES.source;
const OTHERS = Object.keys(LOCALES.locales).filter((l) => l !== SOURCE && l !== LANG);
const flat = (obj, prefix = '', out = {}) => {
  if (Array.isArray(obj)) obj.forEach((v, i) => flat(v, `${prefix}[${i}]`, out));
  else if (obj && typeof obj === 'object') Object.entries(obj).forEach(([k, v]) => { if (k !== '$comment') flat(v, prefix ? `${prefix}.${k}` : k, out); });
  else out[prefix] = obj;
  return out;
};
// Isolation marks (U+2068, U+2069) are invisible: shown as ⁅ ⁆ so that the reviewer keeps them.
const show = (v) => (typeof v === 'string' ? v.replace(/⁨/g, '⁅').replace(/⁩/g, '⁆') : String(v));
const csv = (v) => `"${show(v).replace(/"/g, '""')}"`;

const rows = [];
for (const domain of ['site', 'report', 'rules', 'deck']) {
  const src = flat(loadCatalog(domain, SOURCE));
  const tr = flat(loadCatalog(domain, LANG));
  const others = OTHERS.map((l) => flat(loadCatalog(domain, l)));
  for (const [key, value] of Object.entries(src)) {
    if (typeof value !== 'string' || value === tr[key] && !/[a-z]/i.test(value)) continue;
    rows.push([domain, key, value, ...others.map((o) => o[key] ?? ''), tr[key] ?? '']);
  }
}
const FIX = path.resolve(I18N_DIR, '..', 'server', 'fixtures');
for (const file of readdirSync(path.join(FIX, SOURCE))) {
  const src = flat(JSON.parse(readFileSync(path.join(FIX, SOURCE, file), 'utf8')));
  const tr = flat(JSON.parse(readFileSync(path.join(FIX, LANG, file), 'utf8')));
  const others = OTHERS.map((l) => flat(JSON.parse(readFileSync(path.join(FIX, l, file), 'utf8'))));
  for (const [key, value] of Object.entries(src)) {
    if (typeof value !== 'string' || value === tr[key]) continue;
    rows.push([`fixtures/${file}`, key, value, ...others.map((o) => o[key] ?? ''), tr[key] ?? '']);
  }
}
const head = ['Table', 'Key', `Reference (${SOURCE})`, ...OTHERS.map((l) => `Version ${l}`), `Text to review (${LANG})`, 'OK? (yes/no)', 'Proposed text', 'Comment'];
const out = path.join(I18N_DIR, 'review', `review-${LANG}.csv`);
writeFileSync(out, `\uFEFF${[head, ...rows.map((r) => [...r, '', '', ''])].map((r) => r.map(csv).join(',')).join('\r\n')}\r\n`);
console.log(`${rows.length} texts → ${path.relative(process.cwd(), out)}`);
