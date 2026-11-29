import { defineConfig } from 'allure';
import { translator, REPORT_LOCALE } from './i18n/lib/catalog.js';

// The Allure interface itself is shown in the report language (Allure 3 ships en, fr, ar…).
const r = translator('report', REPORT_LOCALE);

export default defineConfig({
  name: r('report.name'),
  output: './allure-report',
  plugins: {
    awesome: { options: { singleFile: true, reportLanguage: REPORT_LOCALE, groupBy: ['epic', 'feature', 'story'] } },
  },
});
