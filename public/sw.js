/**
 * Service Worker de Mental Space.
 * - Guarda en caché todas las páginas y archivos al instalarse (lista generada en el build).
 * - Páginas: primero la red y, sin internet, la copia guardada. Si no hay copia, abre Pide ayuda.
 * - /api (GET): primero la red y, sin internet, la última respuesta guardada.
 * - Archivos con hash (JS, CSS, fuentes): primero la caché.
 */
const VERSION = '__SW_VERSION__';
const PRECACHE = `ms-precache-${VERSION}`;
const RUNTIME = `ms-runtime-${VERSION}`;
const OFFLINE_PAGE = '/pages/ayuda.html';
// El build reemplaza esta lista por todas las rutas de dist/ (ver vite/pwa.js).
const PRECACHE_URLS = self.__PRECACHE_MANIFEST__ || ['/', OFFLINE_PAGE];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(PRECACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== PRECACHE && key !== RUNTIME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(RUNTIME);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached =
      (await caches.match(request, {
        ignoreSearch: request.mode === 'navigate',
        ignoreVary: true,
      })) ||
      (fallbackUrl && (await caches.match(fallbackUrl, { ignoreVary: true })));
    if (cached) return cached;
    throw new Error('Sin conexión y sin copia guardada');
  }
}

async function cacheFirst(request) {
  // ignoreVary: los scripts de módulo llevan cabecera Origin y no deben fallar por eso.
  const cached = await caches.match(request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(RUNTIME)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // POST/DELETE siempre van a la red
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // p. ej. mosaicos del mapa

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, OFFLINE_PAGE));
  } else if (url.pathname.startsWith('/api/')) {
    if (url.pathname.startsWith('/api/mood')) return; // datos personales: no se guardan en caché
    event.respondWith(networkFirst(request));
  } else {
    event.respondWith(cacheFirst(request));
  }
});
