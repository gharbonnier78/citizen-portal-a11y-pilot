// Captures every state of the portal in one language: title, lang, dir, accessibility
// tree (ARIA snapshot) and visible text. Used to compare languages and versions.
//   node scripts/snapshot-site.mjs <locale> <output.json> [screenshotDir]
// Interactions use the translation tables, never hard-coded labels.
import { chromium } from '@playwright/test';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { translator, localeInfo } from '../i18n/lib/catalog.js';

const [locale = 'en', output = `snapshot-${locale}.json`, shots] = process.argv.slice(2);
const t = translator('site', locale);
const BASE = `http://localhost:${process.env.PORT ?? 4173}/${locale}`;
const SEARCH = { en: 'birth', fr: 'naissance', ar: 'الازدياد' }[locale] ?? 'birth';
const me = JSON.parse(readFileSync(new URL(`../server/fixtures/${localeInfo(locale).from ?? locale}/me.json`, import.meta.url), 'utf8'));
// "Next tab" key: ArrowRight in left-to-right languages, ArrowLeft in right-to-left ones (ARIA APG).
const NEXT = localeInfo(locale).dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';

const browser = await chromium.launch(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, locale: t.intl, timezoneId: 'Europe/Paris' });
const out = {};
if (shots) mkdirSync(shots, { recursive: true });
const snap = async (id) => {
  await page.waitForLoadState('networkidle');
  out[id] = {
    path: new URL(page.url()).pathname,
    title: await page.title(),
    lang: await page.evaluate(() => document.documentElement.lang),
    dir: await page.evaluate(() => document.documentElement.dir || 'ltr'),
    aria: await page.locator('body').ariaSnapshot(),
    text: await page.evaluate(() => document.body.innerText),
  };
  if (shots) await page.screenshot({ path: `${shots}/${id}.png`, fullPage: true });
};
const label = (key) => page.getByLabel(new RegExp(t(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));

await page.goto(`${BASE}/`); await page.getByRole('heading', { level: 3 }).first().waitFor(); await snap('home');
await page.getByRole('searchbox').fill(SEARCH); await page.getByRole('button', { name: t('home.search.button') }).click(); await snap('home-search');
await page.goto(`${BASE}/news`); await page.getByRole('heading', { level: 2 }).first().waitFor(); await snap('news-list');
await page.getByRole('link').filter({ hasText: '2027' }).first().click(); await page.locator('article p').nth(2).waitFor(); await snap('news-article');
await page.goto(`${BASE}/services/birth-certificate`); await snap('bc-step1');
await page.getByRole('button', { name: t('bc.action.continue') }).click(); await snap('bc-step1-errors');
await label('bc.field.lastName').fill('Martin'); await label('bc.field.firstName').fill('Camille');
await label('bc.field.birthDate').fill('12/03/1984'); await label('bc.field.birthPlace').fill('Lyon');
await page.getByRole('button', { name: t('bc.action.continue') }).click(); await snap('bc-step2');
await label('bc.field.email').fill('camille.martin@example.org'); await label('bc.field.address').fill('12 rue des Lilas, 75011 Paris');
await page.getByRole('button', { name: t('bc.action.continue') }).click(); await snap('bc-step3');
await page.getByRole('button', { name: t('bc.action.submit') }).click(); await page.getByTestId('reference').waitFor(); await snap('bc-confirmation');
await page.goto(`${BASE}/sign-in`); await snap('sign-in');
await page.getByLabel(t('login.identifier')).fill('camille'); await page.getByLabel(t('login.password')).fill('demo');
await page.getByRole('button', { name: t('login.submit') }).click(); await page.getByText(`${me.firstName} ${me.lastName}`).waitFor(); await snap('my-account');
await page.getByRole('tab', { name: t('account.tabs.requests') }).focus(); await page.keyboard.press(NEXT); await snap('my-account-documents');
await page.goto(`${BASE}/contact`); await snap('contact');
await page.goto(`${BASE}/accessibility`); await snap('accessibility');
await page.goto(`${BASE}/does-not-exist`); await snap('not-found');
writeFileSync(output, `${JSON.stringify(out, null, 2)}\n`);
await browser.close();
console.log(`${Object.keys(out).length} states captured (${locale}) → ${output}`);
