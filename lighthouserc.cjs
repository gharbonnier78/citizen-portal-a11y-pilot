// Lighthouse CI: optional complement. Its accessibility score is also based on
// axe-core (a subset of the rules, static pages only, no journeys). Mostly useful
// to track performance and best practices over time. Every site language is audited.
const { locales } = require('./i18n/locales.json');

const PAGES = ['', 'news', 'services/birth-certificate', 'contact'];
const urls = Object.keys(locales).flatMap((l) => PAGES.map((p) => `http://localhost:4173/${l}/${p}`));

module.exports = {
  ci: {
    collect: {
      startServerCommand: 'npm run start',
      startServerReadyPattern: 'Citizen portal',
      url: urls,
      numberOfRuns: 1,
      settings: { preset: 'desktop', chromeFlags: '--no-sandbox --headless=new', onlyCategories: ['accessibility', 'best-practices', 'performance'] },
    },
    assert: {
      // Same logic as the axe baseline: the legacy page has a "floor" threshold equal
      // to its initial score (0.82) — it must not go down; the other pages ≥ 0.9.
      assertMatrix: [
        {
          matchingUrlPattern: '.*/contact$',
          assertions: { 'categories:accessibility': ['error', { minScore: 0.82 }] },
        },
        {
          matchingUrlPattern: '^(?!.*/contact$).*',
          assertions: {
            'categories:accessibility': ['error', { minScore: 0.9 }],
            'categories:best-practices': ['warn', { minScore: 0.9 }],
            'categories:performance': ['warn', { minScore: 0.8 }],
          },
        },
      ],
    },
    upload: { target: 'filesystem', outputDir: './lighthouse-report' },
  },
};
