import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { checkA11y } from '../support/a11y.js';

test.describe('Parcours 3 — Consulter mes informations (zone AAA)', () => {
  test('Connexion → mon espace → onglet documents @a11y', async ({ page }) => {
    await allure.epic('Portail citoyen');
    await allure.feature('Espace personnel');
    await allure.story('Consulter mes informations et documents');
    await allure.severity('critical');

    await test.step('Se connecter', async () => {
      await page.goto('/connexion');
      await checkA11y(page, { stepId: 'connexion', level: 'AA', name: 'Connexion' });
      await page.getByLabel('Identifiant').fill('camille');
      await page.getByLabel('Mot de passe').fill('demo');
      await page.getByRole('button', { name: 'Se connecter' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Mon espace' })).toBeVisible();
      await expect(page.getByText('Camille Martin')).toBeVisible();
    });
    await checkA11y(page, { stepId: 'mon-espace-demarches', level: 'AAA', name: 'Mon espace — démarches' });

    await test.step('Passer à l’onglet « Mes documents » au clavier', async () => {
      await page.getByRole('tab', { name: 'Mes démarches' }).focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('tab', { name: 'Mes documents' })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByRole('tab', { name: 'Mes documents' })).toBeFocused();
      await expect(page.getByRole('link', { name: /Télécharger le document « Avis d'imposition 2026 »/ })).toBeVisible();
    });
    await checkA11y(page, { stepId: 'mon-espace-documents', level: 'AAA', name: 'Mon espace — documents' });
  });
});
