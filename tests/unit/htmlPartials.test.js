import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { applyPartials, renderNavLinks, NAV_LINKS } from '../../vite/htmlPartials.js';

const partialsDir = resolve(import.meta.dirname, '../../src/partials');

describe('htmlPartials (plugin de Vite)', () => {
  it('marca solo la página actual con aria-current', () => {
    const html = renderNavLinks('/pages/ayuda.html');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('href="/pages/ayuda.html" aria-current="page"');
  });

  it('marca Inicio en la raíz', () => {
    expect(renderNavLinks('/index.html')).toContain('href="/" aria-current="page"');
  });

  it('inserta navbar, footer y modal de ayuda en la página', () => {
    const page = '<!-- @include header --><!-- @include footer --><!-- @include crisis -->';
    const out = applyPartials(page, '/index.html', partialsDir);
    expect(out).toContain('Saltar al contenido');
    for (const { href } of NAV_LINKS) expect(out).toContain(`href="${href}"`);
    expect(out).toContain('data-crisis-dialog');
    expect(out).toContain('tel:8009112000');
    expect(out).not.toContain('@include');
  });
});
