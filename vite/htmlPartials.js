/**
 * Plugin de Vite que inserta fragmentos HTML compartidos (navbar, footer, modal de ayuda)
 * en cada página. Así el HTML final ya trae el menú y el footer aunque JavaScript falle,
 * lo cual es mejor para accesibilidad y SEO, y evitamos copiar el mismo código en cada archivo.
 *
 * Uso en una página:  <!-- @include header -->
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const INCLUDE_RE = /<!--\s*@include\s+([\w-]+)\s*-->/g;

/** Rutas del menú principal. `match` es el nombre del archivo HTML que marca el enlace activo. */
export const NAV_LINKS = [
  { href: '/', label: 'Inicio', match: 'index.html' },
  { href: '/pages/aprende.html', label: 'Aprende', match: 'aprende.html' },
  { href: '/pages/herramientas.html', label: 'Herramientas', match: 'herramientas.html' },
  { href: '/pages/consejos.html', label: 'Consejos', match: 'consejos.html' },
  { href: '/pages/mitos.html', label: 'Mitos', match: 'mitos.html' },
  { href: '/pages/ayuda.html', label: 'Pide ayuda', match: 'ayuda.html' },
  { href: '/pages/acerca.html', label: 'Acerca de', match: 'acerca.html' },
];

/** Genera los <li> del menú y marca con aria-current="page" el de la página actual. */
export function renderNavLinks(pagePath) {
  const file = pagePath.split('/').pop() || 'index.html';
  return NAV_LINKS.map(({ href, label, match }) => {
    const current = file === match ? ' aria-current="page"' : '';
    const extra = match === 'ayuda.html' ? ' navbar__link--help' : '';
    return `<li><a class="navbar__link${extra}" href="${href}"${current}>${label}</a></li>`;
  }).join('\n          ');
}

/** Reemplaza cada <!-- @include nombre --> por el contenido de src/partials/nombre.html. */
export function applyPartials(html, pagePath, partialsDir) {
  return html.replace(INCLUDE_RE, (_, name) => {
    const partial = readFileSync(resolve(partialsDir, `${name}.html`), 'utf8');
    return partial.replace('{{navLinks}}', renderNavLinks(pagePath));
  });
}

export default function htmlPartials({ partialsDir }) {
  return {
    name: 'mental-space-html-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        return applyPartials(html, ctx.path, partialsDir);
      },
    },
    // Recarga la página en desarrollo cuando se edita un parcial.
    handleHotUpdate({ file, server }) {
      if (file.startsWith(partialsDir)) server.ws.send({ type: 'full-reload' });
    },
  };
}
