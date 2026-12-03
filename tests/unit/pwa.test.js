import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildPrecacheList } from '../../vite/pwa.js';
import { registerServiceWorker } from '../../src/js/modules/pwa.js';

const publicDir = resolve(import.meta.dirname, '../../public');
const manifest = JSON.parse(readFileSync(resolve(publicDir, 'manifest.json'), 'utf8'));
const sw = readFileSync(resolve(publicDir, 'sw.js'), 'utf8');

describe('PWA', () => {
  it('el manifest permite instalar la app', () => {
    expect(manifest.display).toBe('standalone');
    expect(manifest.lang).toBe('es-MX');
    expect(manifest.start_url).toMatch(/^\//);
    const sizes = manifest.icons.map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    manifest.icons.forEach((i) => expect(existsSync(resolve(publicDir, `.${i.src}`))).toBe(true));
  });

  it('la lista de caché incluye Pide ayuda y omite lo innecesario', () => {
    const list = buildPrecacheList([
      'index.html',
      'pages/ayuda.html',
      'assets/main-abc.js',
      'assets/inter-cyrillic-wght-normal-x.woff2',
      'assets/inter-latin-wght-normal-y.woff2',
      'sw.js',
    ]);
    expect(list).toContain('/');
    expect(list).toContain('/pages/ayuda.html');
    expect(list).toContain('/assets/inter-latin-wght-normal-y.woff2');
    expect(list).not.toContain('/sw.js');
    expect(list).not.toContain('/index.html');
    expect(list.some((u) => u.includes('cyrillic'))).toBe(false);
  });

  it('sin internet, las páginas sin copia abren Pide ayuda', () => {
    expect(sw).toContain("const OFFLINE_PAGE = '/pages/ayuda.html'");
    expect(sw).toContain('__PRECACHE_MANIFEST__');
  });

  it('no guarda en caché el diario sincronizado ni las peticiones POST', () => {
    expect(sw).toMatch(/\/api\/mood/);
    expect(sw).toMatch(/request\.method !== 'GET'/);
  });

  it('solo registra el Service Worker en producción', () => {
    expect(registerServiceWorker({ serviceWorker: {} }, false)).toBe(false);
  });
});
