import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { checkA11y } from '../support/a11y.js';

test.describe("Parcours 2 — Demander un acte de naissance (démarche en 3 étapes)", () => {
  test('Erreurs de saisie → identité → coordonnées → vérification → confirmation @a11y', async ({ page }) => {
    await allure.epic('Portail citoyen');
    await allure.feature('Démarches en ligne');
    await allure.story("Demande d'acte de naissance");
    await allure.severity('blocker');

    await test.step('Ouvrir la démarche', async () => {
      await page.goto('/demarches/acte-naissance');
      await expect(page).toHaveTitle(/étape 1 sur 3/);
    });
    await checkA11y(page, { stepId: 'acte-etape1', level: 'AA', name: 'Étape 1 — Identité (vierge)' });

    await test.step('Soumettre le formulaire vide : erreurs annoncées', async () => {
      await page.getByRole('button', { name: 'Continuer' }).click();
      await expect(page.getByRole('heading', { name: '4 erreur(s) à corriger' })).toBeVisible();
      // Le champ en erreur porte aria-invalid et son message est relié par aria-describedby.
      await expect(page.getByLabel(/Nom de naissance/)).toHaveAttribute('aria-invalid', 'true');
      await expect(page.getByLabel(/Nom de naissance/)).toHaveAccessibleDescription(/obligatoire/);
    });
    await checkA11y(page, { stepId: 'acte-etape1-erreurs', level: 'AA', name: 'Étape 1 — Résumé des erreurs' });

    await test.step('Renseigner l’identité', async () => {
      await page.getByLabel('Copie intégrale').check();
      await page.getByLabel(/Nom de naissance/).fill('Martin');
      await page.getByLabel(/Prénom/).fill('Camille');
      await page.getByLabel(/Date de naissance/).fill('12/03/1984');
      await page.getByLabel(/Commune de naissance/).fill('Lyon');
      await page.getByRole('button', { name: 'Continuer' }).click();
      await expect(page).toHaveTitle(/étape 2 sur 3/);
    });
    await checkA11y(page, { stepId: 'acte-etape2', level: 'AA', name: 'Étape 2 — Coordonnées' });

    await test.step('Renseigner les coordonnées', async () => {
      await page.getByLabel(/Adresse électronique/).fill('camille.martin@example.org');
      await page.getByLabel(/Adresse postale/).fill('12 rue des Lilas, 75011 Paris');
      await page.getByRole('button', { name: 'Continuer' }).click();
      await expect(page.getByRole('heading', { name: 'Vérifiez vos informations' })).toBeVisible();
      await expect(page.getByText('camille.martin@example.org')).toBeVisible();
    });
    await checkA11y(page, { stepId: 'acte-etape3', level: 'AA', name: 'Étape 3 — Vérification' });

    await test.step('Envoyer la demande', async () => {
      await page.getByRole('button', { name: 'Envoyer ma demande' }).click();
      await expect(page.getByTestId('reference')).toHaveText('DEM-2026-000200');
    });
    await checkA11y(page, { stepId: 'acte-confirmation', level: 'AA', name: 'Confirmation' });
  });
});
