import * as allure from 'allure-js-commons';
import { test, expect, exact } from '../support/fixtures.js';
import { r } from '../support/i18n.js';
import { fixture } from '../support/data.js';
import { checkA11y } from '../support/a11y.js';
import { localeInfo } from '../../i18n/lib/catalog.js';

test.describe(r('j3.describe'), () => {
  test(`${r('j3.title')} @a11y`, async ({ page, t, siteLocale }) => {
    await allure.epic(r('epic'));
    await allure.feature(r('j3.feature'));
    await allure.story(r('j3.story'));
    await allure.severity('critical');
    const me = fixture(siteLocale, 'me');

    await test.step(r('j3.s.signIn'), async () => {
      await page.goto('sign-in');
      await checkA11y(page, { stepId: 'sign-in', level: 'AA' });
      await page.getByLabel(t('login.identifier')).fill('camille');
      await page.getByLabel(t('login.password')).fill('demo');
      await page.getByRole('button', { name: t('login.submit') }).click();
      await expect(page.getByRole('heading', { level: 1, name: t('account.heading') })).toBeVisible();
      await expect(page.getByText(`${me.firstName} ${me.lastName}`)).toBeVisible();
    });
    await checkA11y(page, { stepId: 'my-account-requests', level: 'AAA' });

    await test.step(r('j3.s.tab', { tab: t('account.tabs.documents') }), async () => {
      await page.getByRole('tab', { name: t('account.tabs.requests') }).focus();
      // "Next tab": ArrowRight in left-to-right languages, ArrowLeft in right-to-left ones (ARIA APG).
      await page.keyboard.press(localeInfo(siteLocale).dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
      await expect(page.getByRole('tab', { name: t('account.tabs.documents') })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('tab', { name: t('account.tabs.documents') })).toBeFocused();
      await expect(page.getByRole('link', { name: exact(me.documents[0].label) })).toBeVisible();
    });
    await checkA11y(page, { stepId: 'my-account-documents', level: 'AAA' });
  });
});
