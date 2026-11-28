import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import * as allure from 'allure-js-commons';
import { LEVEL_TAGS } from '../../a11y/levels.js';

// Test DIAGNOSTIC (non lié à la référence) : montre que le niveau visé "par conception"
// est réellement différencié. La liste des informations vise A ; scannée en AAA, elle
// doit révéler l'écart (contraste renforcé 1.4.6), alors qu'elle passe en A et AA.
test('Écart de niveau : la zone « A » passe en AA mais pas en AAA @diagnostic', async ({ page }) => {
  await allure.epic('Portail citoyen');
  await allure.feature('Niveaux WCAG par conception');
  await page.goto('/actualites');
  await page.getByRole('heading', { level: 2 }).first().waitFor();

  const scan = async (level) => (await new AxeBuilder({ page }).withTags(LEVEL_TAGS[level]).analyze()).violations.map((v) => v.id);
  const result = { A: await scan('A'), AA: await scan('AA'), AAA: await scan('AAA') };
  await test.info().attach('ecart-niveaux.json', { body: JSON.stringify(result, null, 2), contentType: 'application/json' });

  expect(result.A).toEqual([]);
  expect(result.AA).toEqual([]);
  expect(result.AAA).toContain('color-contrast-enhanced');
});
