/**
 * Lighthouse CI: mide Performance, Accesibilidad, Buenas prácticas y SEO.
 * Meta del proyecto: ≥ 90 en las cuatro categorías.
 * Uso: npm run build && npm run lighthouse
 */
module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      url: [
        'http://localhost/index.html',
        'http://localhost/pages/aprende.html',
        'http://localhost/pages/herramientas.html',
        'http://localhost/pages/ayuda.html',
      ],
      numberOfRuns: process.env.CI ? 3 : 1,
      settings: {
        chromeFlags: '--no-sandbox --headless=new',
      },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['error', { minScore: 0.9 }],
      },
    },
    upload: { target: 'filesystem', outputDir: './lighthouse-report' },
  },
};
