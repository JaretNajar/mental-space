/**
 * Acceso seguro a localStorage. Si el navegador lo bloquea (modo privado, permisos),
 * el sitio sigue funcionando sin guardar preferencias.
 */
export const KEYS = Object.freeze({
  theme: 'ms_theme',
  fontScale: 'ms_fontScale',
  ageGroup: 'ms_ageGroup',
  mood: 'ms_mood',
  calmPlan: 'ms_calmPlan',
  syncCode: 'ms_syncCode',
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

export function removeItem(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Sin acceso a localStorage: no hay nada que borrar.
  }
}

/** Lee un valor JSON; si no existe o está dañado, regresa el valor por defecto. */
export function getJSON(key, fallback) {
  const raw = getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function setJSON(key, value) {
  return setItem(key, JSON.stringify(value));
}
