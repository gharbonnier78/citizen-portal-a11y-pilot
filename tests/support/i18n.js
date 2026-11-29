// Test-side access to the translation tables.
//  - r(...)  : report language (REPORT_LOCALE) — test titles, steps, summaries, messages.
//  - rules   : explanations of axe rules in the report language.
//  - site(l) : site texts in the language under test, to find elements by their real label.
import { translator, loadCatalog, REPORT_LOCALE } from '../../i18n/lib/catalog.js';

export const r = translator('report', REPORT_LOCALE);
export const rules = loadCatalog('rules', REPORT_LOCALE);
export const site = (locale) => translator('site', locale);
export { REPORT_LOCALE };
