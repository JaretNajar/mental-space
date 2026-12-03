/**
 * Selector de tema: claro, oscuro y alto contraste.
 * El tema se aplica con el atributo data-theme en <html> y el CSS cambia las variables.
 */
import { getItem, setItem, KEYS } from '../services/storage.js';

export const THEMES = ['light', 'dark', 'contrast'];

export function isValidTheme(theme) {
  return THEMES.includes(theme);
}

/** Tema guardado por el usuario o, si no hay, el del sistema operativo. */
export function resolveInitialTheme(stored, prefersDark = false) {
  if (isValidTheme(stored)) return stored;
  return prefersDark ? 'dark' : 'light';
}

export function applyTheme(theme, root = document.documentElement) {
  const safeTheme = isValidTheme(theme) ? theme : 'light';
  root.dataset.theme = safeTheme;
  return safeTheme;
}

export function setTheme(theme, root = document.documentElement) {
  const applied = applyTheme(theme, root);
  setItem(KEYS.theme, applied);
  return applied;
}

export function initTheme(root = document.documentElement) {
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const current = applyTheme(resolveInitialTheme(getItem(KEYS.theme), prefersDark), root);

  document.querySelectorAll('[data-theme-select]').forEach((select) => {
    select.value = current;
    select.addEventListener('change', (event) => setTheme(event.target.value, root));
  });
  return current;
}
