import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { checkA11y } from '../support/a11y.js';

test.describe('Parcours 1 — Consulter les informations gouvernementales', () => {
  test('Accueil → recherche → informations officielles → article @a11y', async ({ page }) => {
    await allure.epic('Portail citoyen');
    await allure.feature('Information du citoyen');
    await allure.story('Consulter une information officielle');
    await allure.severity('critical');

    await test.step("Ouvrir la page d'accueil", async () => {
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1, name: 'Bienvenue sur le portail citoyen' })).toBeVisible();
      await expect(page.getByRole('listitem').filter({ hasText: 'Demander un acte de naissance' })).toBeVisible();
    });
    await checkA11y(page, { stepId: 'accueil', level: 'AA', name: 'Accueil' });

    await test.step('Rechercher « naissance »', async () => {
      await page.getByRole('searchbox', { name: /Rechercher une démarche/ }).fill('naissance');
      await page.getByRole('button', { name: 'Rechercher' }).click();
      await expect(page.getByTestId('result-count')).toHaveText('1 résultat(s) pour « naissance »');
    });
    await checkA11y(page, { stepId: 'accueil-recherche', level: 'AA', name: 'Accueil — résultats de recherche' });

    await test.step('Ouvrir les informations officielles', async () => {
      await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('link', { name: 'Informations officielles' }).click();
      await expect(page).toHaveTitle(/Informations officielles/);
      await expect(page.getByRole('heading', { level: 2 })).toHaveCount(3);
    });
    await checkA11y(page, { stepId: 'actualites-liste', level: 'A', name: 'Liste des informations officielles' });

    await test.step('Lire un article', async () => {
      await page.getByRole('link', { name: /Calendrier fiscal 2027/ }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Calendrier fiscal 2027/);
      await expect(page.getByRole('link', { name: 'Retour à la liste des informations officielles' })).toBeVisible();
    });
    await checkA11y(page, { stepId: 'actualites-article', level: 'A', name: 'Article' });
  });
});
