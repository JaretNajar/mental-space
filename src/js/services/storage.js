/**
 * Acceso seguro a localStorage. Si el navegador lo bloquea (modo privado, permisos),
 * el sitio sigue funcionando sin guardar preferencias.
 */
export const KEYS = Object.freeze({
  theme: 'ms_theme',
  fontScale: 'ms_fontScale',
});

export function getItem(key, fallback = null) {
  try {
    const value = window.localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

export function setItem(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
    return true;
  } catch {
    return false;
  }
}
