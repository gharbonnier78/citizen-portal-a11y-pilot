import { defineConfig, devices } from '@playwright/test';
import os from 'node:os';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PORT = Number(process.env.PORT ?? 4173);
const sha = (() => { try { return execSync('git rev-parse --short HEAD').toString().trim(); } catch { return 'n/a'; } })();

export default defineConfig({
  testDir: './tests',
  // Ordre et parallélisme fixes : exécutions comparables d'un run à l'autre.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 30_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Facultatif : navigateur déjà présent sur la machine (sinon Chromium de Playwright).
    launchOptions: process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {},
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } }],
  // Si l'application tourne déjà en arrière-plan (étape 4 de la CI), elle est réutilisée.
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
        'Application': 'Portail citoyen (back-end mocké)',
        'axe-core': require('axe-core/package.json').version,
        'Playwright': require('@playwright/test/package.json').version,
        'Node.js': process.version,
        'OS': `${os.platform()} ${os.release()}`,
        'Commit': process.env.GITHUB_SHA?.slice(0, 7) ?? sha,
      },
      categories: [
        { name: "Nouvelles violations d'accessibilité (hors référence)", messageRegex: '.*\\[A11Y-NEW\\].*' },
        { name: 'Exclusions expirées ou invalides', messageRegex: '.*\\[A11Y-EXCLUSION\\].*' },
        { name: 'Incohérence niveau déclaré / niveau testé', messageRegex: '.*\\[A11Y-LEVEL\\].*' },
        { name: 'Défauts fonctionnels du parcours', matchedStatuses: ['failed'] },
        { name: 'Erreurs techniques', matchedStatuses: ['broken'] },
      ],
    }],
  ],
});
