/**
 * Control de tamaño de letra (A− / A+). Cambia la variable --font-scale en <html>,
 * de la que dependen todos los tamaños del sitio.
 */
import { getItem, setItem, KEYS } from '../services/storage.js';

export const MIN_SCALE = 0.875;
export const MAX_SCALE = 1.5;
export const STEP = 0.125;

export function clampScale(value) {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) return 1;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, number));
}

export function applyScale(scale, root = document.documentElement) {
  const safe = clampScale(scale);
  root.style.setProperty('--font-scale', String(safe));
  return safe;
}

export function changeScale(direction, root = document.documentElement) {
  const current = clampScale(root.style.getPropertyValue('--font-scale') || 1);
  const next = applyScale(current + direction * STEP, root);
  setItem(KEYS.fontScale, next);
  updateButtons(next);
  return next;
}

function updateButtons(scale) {
  document.querySelectorAll('[data-font-decrease]').forEach((b) => {
    b.disabled = scale <= MIN_SCALE;
  });
  document.querySelectorAll('[data-font-increase]').forEach((b) => {
    b.disabled = scale >= MAX_SCALE;
  });
}

export function initFontSize(root = document.documentElement) {
  const scale = applyScale(getItem(KEYS.fontScale, 1), root);
  updateButtons(scale);
  document
    .querySelectorAll('[data-font-decrease]')
    .forEach((b) => b.addEventListener('click', () => changeScale(-1, root)));
  document
    .querySelectorAll('[data-font-increase]')
    .forEach((b) => b.addEventListener('click', () => changeScale(1, root)));
  return scale;
}
