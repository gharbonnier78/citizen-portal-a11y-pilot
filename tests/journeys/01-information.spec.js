import * as allure from 'allure-js-commons';
import { test, expect } from '../support/fixtures.js';
import { r } from '../support/i18n.js';
import { fixture, SEARCH_TERM } from '../support/data.js';
import { checkA11y } from '../support/a11y.js';

test.describe(r('j1.describe'), () => {
  test(`${r('j1.title')} @a11y`, async ({ page, t, siteLocale }) => {
    await allure.epic(r('epic'));
    await allure.feature(r('j1.feature'));
    await allure.story(r('j1.story'));
    await allure.severity('critical');
    const services = fixture(siteLocale, 'services');
    const news = fixture(siteLocale, 'news');
    const query = SEARCH_TERM[siteLocale];

    await test.step(r('j1.s.openHome'), async () => {
      await page.goto('./');
      await expect(page.getByRole('heading', { level: 1, name: t('home.heading') })).toBeVisible();
      await expect(page.getByRole('listitem').filter({ hasText: services[0].title })).toBeVisible();
    });
    await checkA11y(page, { stepId: 'home', level: 'AA' });

    await test.step(r('j1.s.search', { query }), async () => {
      await page.getByRole('searchbox', { name: t('home.search.field') }).fill(query);
      await page.getByRole('button', { name: t('home.search.button') }).click();
      await expect(page.getByTestId('result-count')).toHaveText(t('home.search.results', { count: 1, query }));
    });
    await checkA11y(page, { stepId: 'home-search', level: 'AA' });

    await test.step(r('j1.s.openNews'), async () => {
      await page.getByRole('navigation', { name: t('layout.nav.label') }).getByRole('link', { name: t('layout.nav.news') }).click();
      await expect(page).toHaveTitle(t('app.titleSuffix', { title: t('news.title') }));
      await expect(page.getByRole('heading', { level: 2 })).toHaveCount(news.length);
    });
    await checkA11y(page, { stepId: 'news-list', level: 'A' });

    await test.step(r('j1.s.readArticle'), async () => {
      await page.getByRole('link', { name: news[0].title }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(news[0].title);
      await expect(page.getByRole('link', { name: t('article.back') })).toBeVisible();
    });
    await checkA11y(page, { stepId: 'news-article', level: 'A' });
  });
});
