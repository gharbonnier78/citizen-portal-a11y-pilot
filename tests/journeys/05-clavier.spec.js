import { test, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';

// Contrôles clavier AUTOMATISABLES. Ils ne remplacent pas un essai réel au clavier
// ni avec un lecteur d'écran : ils vérifient seulement des propriétés observables.
test.describe('Parcours 5 — Navigation au clavier (contrôles automatisables)', () => {
  test.beforeEach(async () => {
    await allure.epic('Portail citoyen');
    await allure.feature('Clavier');
  });

  test('Le lien d’évitement est le premier arrêt et mène au contenu', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Aller au contenu principal' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.locator('#contenu')).toBeFocused();
  });

  test('Le formulaire de démarche se remplit et se soumet au clavier seul', async ({ page }) => {
    await page.goto('/demarches/acte-naissance');
    await page.getByLabel('Copie intégrale').focus();
    const order = [];
    for (let i = 0; i < 6; i += 1) {
      await page.keyboard.press('Tab');
      order.push(await page.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim()));
    }
    // Ordre de tabulation logique, conforme à l'ordre visuel.
    expect(order).toEqual(['lastName', 'firstName', 'birthDate', 'birthPlace', 'Continuer', order[5]]);
    await page.getByLabel('Copie intégrale').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.type('Martin');
    await page.keyboard.press('Tab'); await page.keyboard.type('Camille');
    await page.keyboard.press('Tab'); await page.keyboard.type('12/03/1984');
    await page.keyboard.press('Tab'); await page.keyboard.type('Lyon');
    await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    await expect(page).toHaveTitle(/étape 2 sur 3/);
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });

  test('Chaque élément focalisable a un indicateur de focus visible', async ({ page }) => {
    await page.goto('/');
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
    expect(missing, 'Éléments sans focus visible (WCAG 2.4.7)').toEqual([]);
  });
});
