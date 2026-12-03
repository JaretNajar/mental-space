import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import htmlPartials from './vite/htmlPartials.js';
import pwa from './vite/pwa.js';

const root = resolve(import.meta.dirname, 'src');
const pages = ['aprende', 'herramientas', 'ayuda', 'consejos', 'mitos', 'acerca'];

export default defineConfig({
  root,
  appType: 'mpa', // sitio multipágina: rutas desconocidas no regresan index.html
  publicDir: resolve(import.meta.dirname, 'public'),
  plugins: [htmlPartials({ partialsDir: resolve(root, 'partials') }), pwa()],
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      // Sitio multipágina: cada HTML es un punto de entrada.
      input: {
        main: resolve(root, 'index.html'),
        notFound: resolve(root, '404.html'),
        ...Object.fromEntries(pages.map((p) => [p, resolve(root, `pages/${p}.html`)])),
      },
    },
  },
  test: {
    root: import.meta.dirname,
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.js'],
  },
});
