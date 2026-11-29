import { defineConfig, devices } from '@playwright/test';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { REAL_LOCALES, LOCALES, translator, REPORT_LOCALE } from './i18n/lib/catalog.js';

// Languages:
//  - SITE_LOCALES  : languages of the site under test (default: all of them), e.g. "fr" or "en,fr".
//  - REPORT_LOCALE : language of test titles, steps and reports (default: en).
// The two are independent: the Arabic site can be tested with an English report.
const require = createRequire(import.meta.url);
const PORT = Number(process.env.PORT ?? 4173);
const SITE_LOCALES = (process.env.SITE_LOCALES ?? REAL_LOCALES.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const r = translator('report', REPORT_LOCALE);
const sha = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch { return 'n/a'; } })();
const chrome = { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } };
const siteProject = (locale, testDir) => ({
  name: `site-${locale}`,
  testDir,
  use: {
    ...chrome,
    siteLocale: locale,
    baseURL: `http://localhost:${PORT}/${locale}/`,
    locale: (LOCALES.locales[locale] ?? LOCALES.pseudo[locale]).intl,
  },
});

export default defineConfig({
  // Fixed order and parallelism: runs are comparable from one execution to the next.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 30_000,
  use: {
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Optional: a browser already installed on the machine (otherwise Playwright's Chromium).
    launchOptions: process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {},
  },
  projects: [
    { name: 'unit', testDir: './tests/unit' },
    ...SITE_LOCALES.map((locale) => siteProject(locale, './tests/journeys')),
    ...(process.env.SKIP_PSEUDO === '1' ? [] : Object.keys(LOCALES.pseudo).map((locale) => ({ ...siteProject(locale, './tests/pseudo'), name: `pseudo-${locale}` }))),
  ],
  // If the application is already running in the background (step 4 of the CI), it is reused.
  webServer: {
    command: 'npm run start',
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['allure-playwright', {
      resultsDir: 'allure-results',
      detail: true,
      suiteTitle: true,
      environmentInfo: {
        [r('env.application')]: r('env.applicationValue'),
        [r('env.siteLocales')]: SITE_LOCALES.join(', '),
        [r('env.reportLocale')]: REPORT_LOCALE,
        'axe-core': require('axe-core/package.json').version,
        Playwright: require('@playwright/test/package.json').version,
        'Node.js': process.version,
        OS: `${os.platform()} ${os.release()}`,
        Commit: process.env.GITHUB_SHA?.slice(0, 7) ?? sha,
      },
      categories: [
        { name: r('cat.new'), messageRegex: '.*\\[A11Y-NEW\\].*' },
        { name: r('cat.exclusion'), messageRegex: '.*\\[A11Y-EXCLUSION\\].*' },
        { name: r('cat.level'), messageRegex: '.*\\[A11Y-LEVEL\\].*' },
        { name: r('cat.functional'), matchedStatuses: ['failed'] },
        { name: r('cat.technical'), matchedStatuses: ['broken'] },
      ],
    }],
  ],
});
