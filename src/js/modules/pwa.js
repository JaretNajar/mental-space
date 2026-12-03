/**
 * Registro del Service Worker, botón "Instalar app" y aviso cuando no hay conexión.
 */
export function registerServiceWorker(nav = navigator, isProd = import.meta.env.PROD) {
  if (!isProd || !('serviceWorker' in nav)) return false;
  window.addEventListener('load', () => {
    nav.serviceWorker.register('/sw.js').catch(() => {
      // Si falla, el sitio funciona igual, solo sin modo offline.
    });
  });
  return true;
}

export function initInstallButton(root = document) {
  const buttons = root.querySelectorAll('[data-install]');
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event;
    buttons.forEach((b) => (b.hidden = false));
  });
  buttons.forEach((button) =>
    button.addEventListener('click', async () => {
      if (!deferred) return;
      deferred.prompt();
      await deferred.userChoice.catch(() => null);
      deferred = null;
      buttons.forEach((b) => (b.hidden = true));
    }),
  );
  window.addEventListener('appinstalled', () => buttons.forEach((b) => (b.hidden = true)));
}

export function initOfflineNotice(root = document) {
  const notice = root.querySelector('[data-offline-notice]');
  if (!notice) return;
  const update = () => {
    notice.hidden = navigator.onLine !== false;
  };
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();
}
