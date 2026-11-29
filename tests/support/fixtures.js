// Playwright fixtures shared by the journeys. Each project of playwright.config.js
// sets `siteLocale` (language of the site under test) and a baseURL ending in /<locale>/,
// so that journeys navigate with relative paths: page.goto('news').
import { test as base, expect } from '@playwright/test';
import * as allure from 'allure-js-commons';
import { site, r } from './i18n.js';

export const test = base.extend({
  siteLocale: ['en', { option: true }],
  t: async ({ siteLocale }, use) => use(site(siteLocale)),
  // Records the language and the exact browser under test in the report, for every test.
  _localeParam: [async ({ siteLocale, browserName, browser }, use) => {
    await allure.parameter(r('param.siteLocale'), siteLocale);
    await allure.parameter(r('param.browser'), `${browserName} ${browser.version()}`);
    await use();
  }, { auto: true }],
});
export { expect };

/** Exact-text regular expression (escapes the translated text). */
export const exact = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
