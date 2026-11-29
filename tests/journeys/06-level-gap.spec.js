import AxeBuilder from '@axe-core/playwright';
import * as allure from 'allure-js-commons';
import { test, expect } from '../support/fixtures.js';
import { r } from '../support/i18n.js';
import { LEVEL_TAGS } from '../../a11y/levels.js';
import { needsCursiveComplement, addCursiveContrast } from '../support/cursive-contrast.js';

// DIAGNOSTIC test (not tied to the baseline): shows that the level targeted "by design"
// is really differentiated. The news list targets A; scanned at AAA, it must reveal the
// gap (enhanced contrast, 1.4.6), whereas it passes at A and AA.
test(`${r('j6.title')} @diagnostic`, async ({ page, siteLocale }) => {
  await allure.epic(r('epic'));
  await allure.feature(r('j6.feature'));
  await page.goto('news');
  await page.getByRole('heading', { level: 2 }).first().waitFor();

  const scan = async (level) => {
    const results = await new AxeBuilder({ page }).withTags(LEVEL_TAGS[level]).analyze();
    if (needsCursiveComplement(siteLocale)) await addCursiveContrast(page, results, siteLocale);
    return results.violations.map((v) => v.id);
  };
  const result = { A: await scan('A'), AA: await scan('AA'), AAA: await scan('AAA') };
  await test.info().attach('level-gap.json', { body: JSON.stringify(result, null, 2), contentType: 'application/json' });

  expect(result.A).toEqual([]);
  expect(result.AA).toEqual([]);
  expect(result.AAA).toContain('color-contrast-enhanced');
});
