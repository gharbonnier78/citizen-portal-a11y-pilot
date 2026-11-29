import { defineConfig, devices, chromium } from '@playwright/test';
import { BUILD, LIBRARIES, installedVersion, operatingSystem } from './scripts/build-info.mjs';
import { REAL_LOCALES, LOCALES, translator, REPORT_LOCALE } from './i18n/lib/catalog.js';

// Languages:
//  - SITE_LOCALES  : languages of the site under test (default: all of them), e.g. "fr" or "en,fr".
//  - REPORT_LOCALE : language of test titles, steps and reports (default: en).
// The two are independent: the Arabic site can be tested with an English report.
const PORT = Number(process.env.PORT ?? 4173);
const SITE_LOCALES = (process.env.SITE_LOCALES ?? REAL_LOCALES.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const r = translator('report', REPORT_LOCALE);
const chrome = { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } };
const launchOptions = process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {};
// Display settings of every test context. They are fixed here and written in the report,
// so that a manual evaluator can reproduce them (or note how their own settings differ).
const display = { colorScheme: 'light', reducedMotion: 'no-preference', forcedColors: 'none', deviceScaleFactor: 1 };

// Exact browser version, read from the browser itself (the one actually launched).
async function browserVersion() {
  try {
    const browser = await chromium.launch(launchOptions);
    const v = browser.version();
    await browser.close();
    return `Chromium ${v}`;
  } catch {
    return 'Chromium (n/a: not installed yet)';
  }
}
const BROWSER = process.env.A11Y_BROWSER_VERSION ?? await browserVersion();
// Worker processes reload this file: reuse the value instead of launching the browser again.
process.env.A11Y_BROWSER_VERSION = BROWSER;
const siteProject = (locale, testDir) => ({
  name: `site-${locale}`,
  testDir,
  use: {
    ...chrome,
    ...display,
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
    launchOptions,
  },
  projects: [
    { name: 'unit', testDir: './tests/unit' },
    ...SITE_LOCALES.map((locale) => siteProject(locale, './tests/journeys')),
    // Right-to-left languages also get the direction checks (mirrored layout, keyboard, isolation).
    ...SITE_LOCALES.filter((locale) => (LOCALES.locales[locale] ?? LOCALES.pseudo[locale]).dir === 'rtl').map((locale) => ({ ...siteProject(locale, './tests/rtl'), name: `rtl-${locale}` })),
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
        [r('env.siteVersion')]: `${BUILD.version} (commit ${BUILD.commit})`,
        [r('env.browser')]: `${BROWSER}${process.env.CHROMIUM_EXECUTABLE_PATH ? ` (${process.env.CHROMIUM_EXECUTABLE_PATH})` : ''}`,
        [r('env.headless')]: r('env.yes'),
        [r('env.viewport')]: `${chrome.viewport.width} × ${chrome.viewport.height} CSS px, deviceScaleFactor ${display.deviceScaleFactor}`,
        [r('env.zoom')]: r('env.zoomValue'),
        [r('env.display')]: `prefers-color-scheme: ${display.colorScheme} · prefers-reduced-motion: ${display.reducedMotion} · forced-colors: ${display.forcedColors}`,
        [r('env.browserLocale')]: SITE_LOCALES.map((l) => `${l} → ${(LOCALES.locales[l] ?? LOCALES.pseudo[l]).intl}`).join(', '),
        [r('env.timezone')]: 'Europe/Paris',
        [r('env.extensions')]: r('env.none'),
        [r('env.os')]: operatingSystem(),
        'Node.js': process.version,
        ...Object.fromEntries(LIBRARIES.map((name) => [r('env.library', { name }), installedVersion(name)])),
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
