import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { checkA11y } from '../support/a11y.js';

test.describe('Parcours 4 — Contacter un conseiller (page héritée, sous référence initiale)', () => {
  test('Formulaire de contact v1 @a11y', async ({ page }) => {
    await allure.epic('Portail citoyen');
    await allure.feature('Contact');
    await allure.story('Envoyer un message (existant non conforme)');
    await allure.severity('normal');
    await allure.description(
      "Page héritée volontairement non conforme. Ses défauts sont dans la référence initiale : ils sont tolérés et listés, " +
      'mais toute nouvelle violation fait échouer le test. Le widget tiers fait l’objet d’une exclusion justifiée (EXC-001).',
    );

    await test.step('Ouvrir le formulaire', async () => {
      await page.goto('/contact');
      await expect(page.getByRole('heading', { level: 1, name: 'Contacter un conseiller' })).toBeVisible();
    });
    await checkA11y(page, { stepId: 'contact-formulaire', level: 'AA', name: 'Contact — formulaire' });

    await test.step('Envoyer un message', async () => {
      await page.getByLabel('Votre message').fill('Bonjour, je souhaite corriger mon adresse.');
      await page.getByRole('button', { name: 'Envoyer' }).click();
      await expect(page.getByRole('status')).toHaveText('Message envoyé (simulation).');
    });
  });
});
