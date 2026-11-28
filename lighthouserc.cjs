// Lighthouse CI : complément optionnel. Son score d'accessibilité repose lui aussi
// sur axe-core (sous-ensemble de règles, pages statiques seulement, sans parcours).
// Utile surtout pour suivre performance et bonnes pratiques dans la durée.
module.exports = {
  ci: {
    collect: {
      startServerCommand: 'npm run start',
      startServerReadyPattern: 'Portail citoyen',
      url: [
        'http://localhost:4173/',
        'http://localhost:4173/actualites',
        'http://localhost:4173/demarches/acte-naissance',
        'http://localhost:4173/contact',
      ],
      numberOfRuns: 1,
      settings: { preset: 'desktop', chromeFlags: '--no-sandbox --headless=new', onlyCategories: ['accessibility', 'best-practices', 'performance'] },
    },
    assert: {
      // Même logique que la référence axe : la page héritée a un seuil "plancher"
      // égal à son score initial (0,82) — il ne doit pas baisser ; les autres pages ≥ 0,9.
      assertMatrix: [
        {
          matchingUrlPattern: '.*/contact$',
          assertions: { 'categories:accessibility': ['error', { minScore: 0.82 }] },
        },
        {
          matchingUrlPattern: '^(?!.*/contact$).*',
          assertions: {
            'categories:accessibility': ['error', { minScore: 0.9 }],
            'categories:best-practices': ['warn', { minScore: 0.9 }],
            'categories:performance': ['warn', { minScore: 0.8 }],
          },
        },
      ],
    },
    upload: { target: 'filesystem', outputDir: './lighthouse-report' },
  },
};
