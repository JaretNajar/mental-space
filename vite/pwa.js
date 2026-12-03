/**
 * Plugin de Vite para la PWA: al terminar el build escribe en dist/sw.js la lista de
 * archivos a guardar en caché y una versión única, para que cada despliegue actualice la caché.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';

/** Fuentes de alfabetos que no usamos (cirílico, griego, vietnamita): no se precargan. */
const SKIP = [/\.map$/, /^sw\.js$/, /cyrillic|greek|vietnamese/, /^_/];

export const FONT_PRELOAD = /(inter|nunito)-latin-wght-normal-[\w-]+\.woff2$/;

export function buildPrecacheList(files) {
  const urls = files
    .map((f) => f.split(sep).join('/'))
    .filter((f) => !SKIP.some((re) => re.test(f)))
    .map((f) => `/${f}`);
  return ['/', ...urls.filter((u) => u !== '/index.html')].sort();
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

export default function pwa() {
  let outDir;
  return {
    name: 'mental-space-pwa',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    // Precarga las fuentes latinas para que el texto no "brinque" cuando terminan de cargar (CLS).
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const fonts = Object.keys(ctx.bundle).filter((f) => FONT_PRELOAD.test(f));
        return {
          html,
          tags: fonts.map((f) => ({
            tag: 'link',
            attrs: {
              rel: 'preload',
              href: `/${f}`,
              as: 'font',
              type: 'font/woff2',
              crossorigin: '',
            },
            injectTo: 'head-prepend',
          })),
        };
      },
    },
    closeBundle() {
      const files = walk(outDir).map((f) => relative(outDir, f));
      const list = buildPrecacheList(files);
      const version = createHash('sha256').update(list.join('|')).digest('hex').slice(0, 10);
      const swPath = join(outDir, 'sw.js');
      const sw = readFileSync(swPath, 'utf8')
        .replace("'__SW_VERSION__'", JSON.stringify(version))
        .replace('self.__PRECACHE_MANIFEST__', JSON.stringify(list));
      writeFileSync(swPath, sw);
    },
  };
}
