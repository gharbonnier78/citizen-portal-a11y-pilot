import { defineConfig } from 'allure';

export default defineConfig({
  name: "Pilote accessibilité — Portail citoyen",
  output: './allure-report',
  plugins: {
    awesome: { options: { singleFile: true, reportLanguage: 'fr', groupBy: ['epic', 'feature', 'story'] } },
  },
});
