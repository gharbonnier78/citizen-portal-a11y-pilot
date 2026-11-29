import * as allure from 'allure-js-commons';
import { test, expect, exact } from '../support/fixtures.js';
import { r } from '../support/i18n.js';
import { checkA11y } from '../support/a11y.js';

test.describe(r('j2.describe'), () => {
  test(`${r('j2.title')} @a11y`, async ({ page, t }) => {
    await allure.epic(r('epic'));
    await allure.feature(r('j2.feature'));
    await allure.story(r('j2.story'));
    await allure.severity('blocker');
    const field = (key) => page.getByLabel(exact(t(key)));
    const stepTitle = (step, name) => t('app.titleSuffix', { title: t('bc.title', { step, total: 3, name: t(name) }) });

    await test.step(r('j2.s.open'), async () => {
      await page.goto('services/birth-certificate');
      await expect(page).toHaveTitle(stepTitle(1, 'bc.steps.identity'));
    });
    await checkA11y(page, { stepId: 'bc-step1', level: 'AA' });

    await test.step(r('j2.s.empty'), async () => {
      await page.getByRole('button', { name: t('bc.action.continue') }).click();
      await expect(page.getByRole('heading', { name: t('bc.errors.heading', { count: 4 }) })).toBeVisible();
      // The field in error carries aria-invalid and its message is linked by aria-describedby.
      await expect(field('bc.field.lastName')).toHaveAttribute('aria-invalid', 'true');
      await expect(field('bc.field.lastName')).toHaveAccessibleDescription(t('bc.errors.required', { label: t('bc.field.lastName') }));
    });
    await checkA11y(page, { stepId: 'bc-step1-errors', level: 'AA' });

    await test.step(r('j2.s.identity'), async () => {
      await page.getByLabel(t('bc.type.full')).check();
      await field('bc.field.lastName').fill('Martin');
      await field('bc.field.firstName').fill('Camille');
      await field('bc.field.birthDate').fill('12/03/1984');
      await field('bc.field.birthPlace').fill('Lyon');
      await page.getByRole('button', { name: t('bc.action.continue') }).click();
      await expect(page).toHaveTitle(stepTitle(2, 'bc.steps.contact'));
    });
    await checkA11y(page, { stepId: 'bc-step2', level: 'AA' });

    await test.step(r('j2.s.contact'), async () => {
      await field('bc.field.email').fill('camille.martin@example.org');
      await field('bc.field.address').fill('12 rue des Lilas, 75011 Paris');
      await page.getByRole('button', { name: t('bc.action.continue') }).click();
      await expect(page.getByRole('heading', { name: t('bc.review.heading') })).toBeVisible();
      await expect(page.getByText('camille.martin@example.org')).toBeVisible();
    });
    await checkA11y(page, { stepId: 'bc-step3', level: 'AA' });

    await test.step(r('j2.s.send'), async () => {
      await page.getByRole('button', { name: t('bc.action.submit') }).click();
      await expect(page.getByTestId('reference')).toHaveText('DEM-2026-000200');
    });
    await checkA11y(page, { stepId: 'bc-confirmation', level: 'AA' });
  });
});
