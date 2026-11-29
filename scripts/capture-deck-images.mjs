// Produces the screenshots used by the presentation, for every language:
//   presentation/img/<lang>/contact-crop.png     — legacy contact page, axe violations outlined
//   presentation/img/<lang>/zoom-button-name.png — zoom on the simulated regression (icon button without a name)
// Requires the application to be running (npm start). Usage: node scripts/capture-deck-images.mjs [en fr ar]
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { REAL_LOCALES, translator, localeInfo } from '../i18n/lib/catalog.js';
import { LEVEL_TAGS } from '../a11y/levels.js';
import { zoomShot } from '../tests/support/explain.js';
import { needsCursiveComplement, addCursiveContrast } from '../tests/support/cursive-contrast.js';

const langs = process.argv.slice(2).length ? process.argv.slice(2) : REAL_LOCALES;
const BASE = `http://localhost:${process.env.PORT ?? 4173}`;
const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {});

for (const lang of langs) {
  const t = translator('site', lang);
  const out = path.resolve(import.meta.dirname, '..', 'presentation', 'img', lang);
  mkdirSync(out, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: localeInfo(lang).intl });
  const page = await context.newPage();

  // 1. Legacy contact page with the axe violations outlined, as in the report.
  await page.goto(`${BASE}/${lang}/contact`);
  await page.getByRole('heading', { level: 1, name: t('contact.heading') }).waitFor();
  const results = await new AxeBuilder({ page }).withTags(LEVEL_TAGS.AA).analyze();
  // Joined scripts (Arabic): same complement as in the tests, so that the same defects are outlined.
  if (needsCursiveComplement(lang)) await addCursiveContrast(page, results, lang);
  const { violations } = results;
  await page.evaluate((sels) => sels.forEach((s) => document.querySelectorAll(s).forEach((el) => {
    el.style.setProperty('outline', '4px dashed #d6001c', 'important');
    el.style.setProperty('outline-offset', '2px', 'important');
  })), violations.flatMap((v) => v.nodes.map((n) => n.target.flat()[0])));
  writeFileSync(path.join(out, 'contact-crop.png'), await page.screenshot({ clip: { x: 0, y: 70, width: 1280, height: 720 } }));

  // 2. Zoom on the simulated regression: an icon button without a name, right after the search button.
  await page.goto(`${BASE}/${lang}/`);
  await page.getByRole('button', { name: t('home.search.button') }).waitFor();
  await page.evaluate((glyph) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'secondary'; b.innerHTML = `<span aria-hidden="true">${glyph}</span>`;
    document.querySelector('form[role="search"] button[type="submit"]').after(b);
  }, t('home.demo.regressionButton'));
  const box = await page.locator('form[role="search"] button.secondary').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height };
  });
  writeFileSync(path.join(out, 'zoom-button-name.png'), await zoomShot(page, 'form[role="search"] button.secondary', box));
  await context.close();
  console.log(`images ${lang} → ${path.relative(process.cwd(), out)}`);
}
await browser.close();
