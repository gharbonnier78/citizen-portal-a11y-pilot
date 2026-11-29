import * as allure from 'allure-js-commons';
import { test, expect } from '../support/fixtures.js';
import { r } from '../support/i18n.js';
import { CONTACT_MESSAGE } from '../support/data.js';
import { checkA11y } from '../support/a11y.js';

test.describe(r('j4.describe'), () => {
  test(`${r('j4.title')} @a11y`, async ({ page, t, siteLocale }) => {
    await allure.epic(r('epic'));
    await allure.feature(r('j4.feature'));
    await allure.story(r('j4.story'));
    await allure.severity('normal');
    await allure.description(r('j4.description'));

    await test.step(r('j4.s.open'), async () => {
      await page.goto('contact');
      await expect(page.getByRole('heading', { level: 1, name: t('contact.heading') })).toBeVisible();
    });
    await checkA11y(page, { stepId: 'contact-form', level: 'AA' });

    await test.step(r('j4.s.send'), async () => {
      await page.getByLabel(t('contact.message')).fill(CONTACT_MESSAGE[siteLocale]);
      await page.getByRole('button', { name: t('contact.send'), exact: true }).click();
      await expect(page.getByRole('status')).toHaveText(t('contact.sent'));
    });
  });
});
