import * as allure from 'allure-js-commons';
import { test, expect } from '../support/fixtures.js';
import { r } from '../support/i18n.js';

// Runs on the pseudo-locale (en-XA): every translatable text is accented and wrapped
// in ⟦ ⟧. A visible text node with plain ASCII letters and no ⟦ therefore did not go
// through the translation tables: it is hard-coded. Texts are also ~30 % longer,
// which reveals truncation and horizontal scrolling.
const ALLOWED = [
  /^[A-Z]{2,}-\d[\d-]*$/, // technical identifiers (request references)
];

async function untranslatedTexts(page) {
  return page.evaluate((allowed) => {
    const res = allowed.map((s) => new RegExp(s));
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.nodeValue.trim();
      const el = node.parentElement;
      if (!text || !/[A-Za-z]/.test(text) || text.includes('⟦')) continue;
      if (el.closest('script,style,[hidden]') || el.closest('time')) continue; // dates come from Intl, not from tables
      if (el.closest('[lang]') !== document.documentElement) continue; // native language names in the switcher
      if (res.some((re) => re.test(text))) continue;
      if (el.closest('[aria-hidden="true"]') && !/[A-Za-z]{2}/.test(text)) continue;
      out.push(text);
    }
    return out;
  }, ALLOWED.map((re) => re.source));
}

test.describe(r('pseudo.describe'), () => {
  test(r('pseudo.title'), async ({ page }) => {
    await allure.epic(r('epic'));
    const found = {};
    const overflow = [];
    const check = async (id) => {
      await page.waitForLoadState('networkidle');
      const texts = await untranslatedTexts(page);
      if (texts.length) found[id] = texts;
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) overflow.push(id);
    };
    await page.goto('./'); await page.locator('h3').first().waitFor(); await check('home');
    await page.goto('news'); await page.locator('h2').first().waitFor(); await check('news-list');
    await page.locator('h2 a').first().click(); await page.locator('article p').nth(2).waitFor(); await check('news-article');
    await page.goto('services/birth-certificate'); await check('bc-step1');
    await page.locator('form button[type="submit"]').click(); await page.locator('.error-summary').waitFor(); await check('bc-step1-errors');
    await page.goto('sign-in'); await check('sign-in');
    await page.locator('#identifier').fill('camille'); await page.locator('#password').fill('demo');
    await page.locator('form button[type="submit"]').click(); await page.locator('table').waitFor(); await check('my-account');
    await page.goto('contact'); await check('contact');
    await page.goto('accessibility'); await check('accessibility');
    await page.goto('does-not-exist'); await check('not-found');

    await test.info().attach('pseudo-check.json', { body: JSON.stringify({ untranslated: found, overflow }, null, 2), contentType: 'application/json' });
    expect(found, r('pseudo.untranslated')).toEqual({});
    expect(overflow, r('pseudo.overflow')).toEqual([]);
  });
});
