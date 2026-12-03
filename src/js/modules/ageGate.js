/**
 * Registro por edad (SPEC sección 4).
 * Solo se pide la edad, se convierte en un GRUPO y se guarda el grupo en localStorage
 * (ms_ageGroup). La edad exacta nunca se guarda ni se envía a ningún servidor.
 */
import { getItem, setItem, removeItem, KEYS } from '../services/storage.js';
import { openDialog, closeDialog } from './crisisButton.js';

/** Grupos válidos. 'none' significa "Prefiero no decirlo" (contenido general). */
export const AGE_GROUPS = ['child', 'teen', 'young', 'adult', 'senior', 'none'];

export const GROUP_LABELS = {
  child: 'Menos de 12 años',
  teen: '12 a 17 años',
  young: '18 a 29 años',
  adult: '30 a 59 años',
  senior: '60 años o más',
  none: 'Sin especificar',
};

export const MIN_AGE = 1;
export const MAX_AGE = 120;
export const AGE_EVENT = 'agegroupchange';

/** Convierte una edad en su grupo. Regresa null si la edad no es válida. */
export function groupFromAge(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,3}$/.test(text)) return null;
  const age = Number(text);
  if (age < MIN_AGE || age > MAX_AGE) return null;
  if (age < 12) return 'child';
  if (age <= 17) return 'teen';
  if (age <= 29) return 'young';
  if (age <= 59) return 'adult';
  return 'senior';
}

/** Grupo guardado: 'teen', 'young', 'adult', 'senior', 'child', 'none' o null si nunca respondió. */
export function getStoredGroup() {
  const stored = getItem(KEYS.ageGroup);
  return AGE_GROUPS.includes(stored) ? stored : null;
}

/** Grupo para filtrar contenido. 'none', 'child' o sin respuesta = contenido general (null). */
export function getAgeGroup() {
  const group = getStoredGroup();
  return ['teen', 'young', 'adult', 'senior'].includes(group) ? group : null;
}

export function applyAgeGroup(group, root = document.documentElement) {
  const value = AGE_GROUPS.includes(group) ? group : 'none';
  root.dataset.ageGroup = value;
  if (document.body) document.body.dataset.ageGroup = value;
  return value;
}

export function setAgeGroup(group) {
  if (!AGE_GROUPS.includes(group)) throw new Error(`Grupo de edad no válido: ${group}`);
  setItem(KEYS.ageGroup, group);
  applyAgeGroup(group);
  document.dispatchEvent(new CustomEvent(AGE_EVENT, { detail: { group } }));
  return group;
}

export function clearAgeGroup() {
  removeItem(KEYS.ageGroup);
  applyAgeGroup('none');
}

/* ---------- Interfaz: modal de bienvenida, botón "Cambiar edad" y aviso para adolescentes ---------- */

function showStep(dialog, step) {
  dialog.querySelectorAll('[data-age-step]').forEach((el) => {
    el.hidden = el.dataset.ageStep !== step;
  });
}

function updateTeenBanner(group) {
  document.querySelectorAll('[data-teen-banner]').forEach((el) => {
    el.hidden = group !== 'teen';
  });
}

function updateChangeButtons(group) {
  document.querySelectorAll('[data-age-current]').forEach((el) => {
    el.textContent = group && group !== 'none' ? GROUP_LABELS[group] : 'sin especificar';
  });
}

export function initAgeGate(root = document) {
  const dialog = root.querySelector('[data-age-dialog]');
  const stored = getStoredGroup();
  applyAgeGroup(stored ?? 'none');
  updateTeenBanner(stored);
  updateChangeButtons(stored);
  if (!dialog) return null;

  const form = dialog.querySelector('[data-age-form]');
  const input = dialog.querySelector('[data-age-input]');
  const error = dialog.querySelector('[data-age-error]');

  const open = () => {
    const current = getStoredGroup();
    showStep(dialog, current === 'child' ? 'child' : 'ask');
    if (error) error.textContent = '';
    input?.removeAttribute('aria-invalid');
    if (input) input.value = '';
    openDialog(dialog);
  };

  const finish = (group) => {
    setAgeGroup(group);
    updateTeenBanner(group);
    updateChangeButtons(group);
    if (group === 'child') showStep(dialog, 'child');
    else closeDialog(dialog);
  };

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const group = groupFromAge(input.value);
    if (!group) {
      error.textContent = `Escribe tu edad con números, entre ${MIN_AGE} y ${MAX_AGE}.`;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    finish(group);
  });

  dialog
    .querySelectorAll('[data-age-skip]')
    .forEach((button) => button.addEventListener('click', () => finish('none')));
  dialog.querySelectorAll('[data-age-retry]').forEach((button) =>
    button.addEventListener('click', () => {
      showStep(dialog, 'ask');
      input?.focus();
    }),
  );
  // Si se cierra con Escape sin responder, se toma como "Prefiero no decirlo".
  dialog.addEventListener('cancel', () => {
    if (!getStoredGroup()) finish('none');
  });

  root
    .querySelectorAll('[data-age-change]')
    .forEach((button) => button.addEventListener('click', open));

  // Primera visita: mostrar la bienvenida. Menores de 12: recordar la pantalla amable.
  if (!stored || stored === 'child') open();
  return { open };
}
