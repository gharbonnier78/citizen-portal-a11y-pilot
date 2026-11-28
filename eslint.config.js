// Couche 1 : lint d'accessibilité JSX (eslint-plugin-jsx-a11y, profil "strict").
// Détecte tôt certains défauts statiques (alt manquant, gestionnaires sur éléments
// non interactifs, ARIA invalide…). Ne voit ni le contraste, ni le DOM final, ni
// les états dynamiques : c'est une première couche, pas un audit.
import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default [
  { ignores: ['dist/**', 'node_modules/**', 'allure-*/**', 'playwright-report/**', 'test-results/**', '.lighthouseci/**', 'examples/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}', 'examples/**/*.{js,jsx}'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { react, 'jsx-a11y': jsxA11y },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,
      ...jsxA11y.flatConfigs.strict.rules,
      'react/prop-types': 'off',
      // Apostrophes françaises dans le texte JSX.
      'react/no-unescaped-entities': 'off',
      // Les h1 reçoivent le focus programmatique au changement de vue (tabIndex=-1) : usage voulu.
      'jsx-a11y/no-noninteractive-tabindex': ['error', { tags: ['h1', 'main', 'div'], roles: ['tabpanel'] }],
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    files: ['server/**/*.js', 'tests/**/*.js', 'a11y/**/*.js', 'scripts/**/*.js', '*.config.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-unused-vars': ['error', { ignoreRestSiblings: true }] },
  },
];
