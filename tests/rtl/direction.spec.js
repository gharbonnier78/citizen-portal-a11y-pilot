import * as allure from 'allure-js-commons';
import { test, expect, exact } from '../support/fixtures.js';
import { r } from '../support/i18n.js';
import { fixture } from '../support/data.js';
import { localeInfo } from '../../i18n/lib/catalog.js';

// Right-to-left languages only (project "rtl-<locale>"). Checks what a mirrored layout
// must guarantee and that axe-core does not check: direction declared before any
// script, mirrored layout, keyboard direction, values isolated from the text around them.
const PAGES = ['', 'news', 'news/tax-calendar-2027', 'services/birth-certificate', 'sign-in', 'contact', 'accessibility'];

test.describe(r('rtl.describe'), () => {
  test.beforeEach(async () => {
    await allure.epic(r('epic'));
    await allure.feature(r('rtl.feature'));
  });

  test(r('rtl.t.served'), async ({ request, siteLocale, baseURL }) => {
    for (const p of PAGES) {
      const html = await (await request.get(`${baseURL}${p}`)).text();
      expect(html, p).toMatch(new RegExp(`<html lang="${siteLocale}" dir="rtl">`));
    }
  });

  test(r('rtl.t.mirrored'), async ({ page, t }) => {
    await page.goto('./');
    const logo = await page.getByRole('link', { name: exact(t('app.name')) }).boundingBox();
    const nav = await page.getByRole('navigation', { name: t('layout.nav.label') }).boundingBox();
    // The logo starts the header: on the right in a right-to-left page.
    expect(logo.x).toBeGreaterThan(nav.x);
    // The skip link appears on the right edge when it gets the focus.
    await page.keyboard.press('Tab');
    const skip = await page.getByRole('link', { name: t('layout.skipLink') }).boundingBox();
    const width = page.viewportSize().width;
    expect(skip.x + skip.width).toBeGreaterThan(width * 0.8);
    // Table cells and form fields are aligned to the start of the line (right).
    await page.goto('services/birth-certificate');
    const label = await page.getByText(t('bc.field.lastName'), { exact: false }).first().boundingBox();
    expect(label.x + label.width).toBeGreaterThan(width / 2);
  });

  test(r('rtl.t.noOverflow'), async ({ page }) => {
    const overflow = [];
    for (const p of PAGES) {
      await page.goto(p);
      await page.waitForLoadState('networkidle');
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) overflow.push(p);
    }
    expect(overflow).toEqual([]);
  });

  test(r('rtl.t.tabs'), async ({ page, t, siteLocale }) => {
    expect(localeInfo(siteLocale).dir).toBe('rtl');
    await page.goto('sign-in');
    await page.getByLabel(t('login.identifier')).fill('camille');
    await page.getByLabel(t('login.password')).fill('demo');
    await page.getByRole('button', { name: t('login.submit') }).click();
    const requests = page.getByRole('tab', { name: t('account.tabs.requests') });
    const documents = page.getByRole('tab', { name: t('account.tabs.documents') });
    await requests.focus();
    // ARIA APG: in a right-to-left tab list, ArrowLeft moves to the next tab, ArrowRight back.
    await page.keyboard.press('ArrowLeft');
    await expect(documents).toBeFocused();
    await expect(documents).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(requests).toBeFocused();
  });

  test(r('rtl.t.isolation'), async ({ page, t, siteLocale }) => {
    // A left-to-right value (tracking number) keeps its order inside right-to-left text.
    expect(t('bc.done.reference', { reference: 'DEM-2026-000200' })).toContain('⁨DEM-2026-000200⁩');
    expect(t('home.search.results', { count: 1, query: 'birth' })).toContain('⁨birth⁩');
    // Email addresses are typed left to right, aligned with the page.
    await page.goto('services/birth-certificate');
    await page.getByLabel(t('bc.type.full')).check();
    const me = fixture(siteLocale, 'me');
    await page.getByLabel(exact(t('bc.field.lastName'))).fill(me.lastName);
    await page.getByLabel(exact(t('bc.field.firstName'))).fill(me.firstName);
    await page.getByLabel(exact(t('bc.field.birthDate'))).fill('12/03/1984');
    await page.getByLabel(exact(t('bc.field.birthPlace'))).fill('Lyon');
    await page.getByRole('button', { name: t('bc.action.continue') }).click();
    const email = page.getByLabel(exact(t('bc.field.email')));
    await expect(email).toHaveCSS('direction', 'ltr');
    // Dates use the conventions of the locale (here ar-MA: Latin digits).
    await page.goto('news');
    const meta = await page.getByText(exact(t('news.published', { date: '' }).trim())).first().textContent();
    expect(meta).toMatch(/[0-9]/);
  });
});

// DIAGNOSTIC: pins down the axe-core limitation that the complement compensates. If a
// future axe-core version evaluates this Arabic text, the first expectation fails: the
// complement (tests/support/cursive-contrast.js) can then be reconsidered.
test(`${r('rtl.t.axeGap')} @diagnostic`, async ({ page, siteLocale }) => {
  await allure.epic(r('epic'));
  await allure.feature(r('rtl.feature'));
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const { addCursiveContrast } = await import('../support/cursive-contrast.js');
  await page.goto('contact');
  await page.waitForLoadState('networkidle');
  const results = await new AxeBuilder({ page }).withRules(['color-contrast']).include('.legacy-note').analyze();
  const raw = { violations: results.violations.length, inapplicable: results.inapplicable.map((x) => x.id) };
  await addCursiveContrast(page, results, siteLocale);
  const completed = results.violations.flatMap((v) => v.nodes.map((n) => `${v.id} :: ${n.target.join(' ')}`));
  await test.info().attach('axe-cursive-gap.json', { body: JSON.stringify({ raw, completed }, null, 2), contentType: 'application/json' });
  expect(raw).toEqual({ violations: 0, inapplicable: ['color-contrast'] });
  expect(completed).toEqual(['color-contrast :: .legacy-note']);
});
