import * as allure from 'allure-js-commons';
import { test, expect } from '../support/fixtures.js';
import { r } from '../support/i18n.js';

// AUTOMATABLE keyboard checks. They do not replace a real keyboard test nor a
// screen reader test: they only verify observable properties.
test.describe(r('j5.describe'), () => {
  test.beforeEach(async () => {
    await allure.epic(r('epic'));
    await allure.feature(r('j5.feature'));
  });

  test(r('j5.t1'), async ({ page, t }) => {
    await page.goto('./');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: t('layout.skipLink') });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });

  test(r('j5.t2'), async ({ page, t }) => {
    await page.goto('services/birth-certificate');
    await page.getByLabel(t('bc.type.full')).focus();
    const order = [];
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      order.push(await page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim()));
    }
    // Logical tab order, matching the visual order.
    expect(order).toEqual(['lastName', 'firstName', 'birthDate', 'birthPlace', t('bc.action.continue'), order[5]]);
    await page.getByLabel(t('bc.type.full')).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.type('Martin');
    await page.keyboard.press('Tab'); await page.keyboard.type('Camille');
    await page.keyboard.press('Tab'); await page.keyboard.type('12/03/1984');
    await page.keyboard.press('Tab'); await page.keyboard.type('Lyon');
    await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    await expect(page).toHaveTitle(t('app.titleSuffix', { title: t('bc.title', { step: 2, total: 3, name: t('bc.steps.contact') }) }));
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });

  test(r('j5.t3'), async ({ page }) => {
    await page.goto('./');
    const missing = [];
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        const cs = getComputedStyle(el);
        if (el === document.body) return { label: 'body', visible: true };
        return { label: el.textContent?.trim().slice(0, 40) || el.id, visible: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 };
      });
      if (!info.visible) missing.push(info.label);
    }
    expect(missing, r('j5.missingFocus')).toEqual([]);
  });
});
