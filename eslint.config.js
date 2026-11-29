// Layer 1: accessibility and i18n lint of the JSX code.
//  - eslint-plugin-jsx-a11y (strict profile): catches some static defects early (missing alt,
//    handlers on non-interactive elements, invalid ARIA…). It sees neither contrast, nor the
//    final DOM, nor dynamic states: a first layer, not an audit.
//  - eslint-plugin-formatjs: no literal text in JSX — every visible text must come from the
//    translation tables (i18n/site), so that no language is ever half-translated.
import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import formatjs from 'eslint-plugin-formatjs';

export default [
  { ignores: ['dist/**', 'node_modules/**', 'allure-*/**', 'playwright-report/**', 'test-results/**', '.lighthouseci/**', 'lighthouse-report/**', 'examples/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}', 'examples/**/*.{js,jsx}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { react, 'jsx-a11y': jsxA11y, formatjs },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,
      ...jsxA11y.flatConfigs.strict.rules,
      'react/prop-types': 'off',
      // h1 elements receive programmatic focus on view change (tabIndex=-1): intended.
      'jsx-a11y/no-noninteractive-tabindex': ['error', { tags: ['h1', 'main', 'div'], roles: ['tabpanel'] }],
      'formatjs/no-literal-string-in-jsx': ['error', { props: { include: [['*', '{aria-label,aria-description,alt,title,placeholder,label}']] } }],
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    files: ['server/**/*.js', 'tests/**/*.js', 'a11y/**/*.js', 'i18n/**/*.js', 'scripts/**/*.{js,mjs}', 'presentation/**/*.mjs', '*.config.js', '*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-unused-vars': ['error', { ignoreRestSiblings: true }] },
  },
];
