/** Ejercicio de anclaje 5-4-3-2-1: un asistente paso a paso con barra de progreso. */
import { el } from '../utils/dom.js';

export const STEPS = [
  { cantidad: 5, sentido: 'ves', icono: '👀', texto: 'Nombra 5 cosas que ves a tu alrededor.' },
  { cantidad: 4, sentido: 'puedes tocar', icono: '✋', texto: 'Nombra 4 cosas que puedes tocar.' },
  { cantidad: 3, sentido: 'escuchas', icono: '👂', texto: 'Nombra 3 sonidos que escuchas.' },
  { cantidad: 2, sentido: 'hueles', icono: '👃', texto: 'Nombra 2 cosas que puedes oler.' },
  { cantidad: 1, sentido: 'saboreas', icono: '👅', texto: 'Nombra 1 cosa que puedes saborear.' },
];

export function progressPercent(stepIndex) {
  return Math.round((Math.min(stepIndex, STEPS.length) / STEPS.length) * 100);
}

export function initGrounding(root = document) {
  const box = root.querySelector('[data-grounding]');
  if (!box) return null;
  const body = box.querySelector('[data-grounding-body]');
  const bar = box.querySelector('[data-grounding-bar]');
  const progress = box.querySelector('[data-grounding-progress]');
  const prev = box.querySelector('[data-grounding-prev]');
  const next = box.querySelector('[data-grounding-next]');
  let step = 0;

  const render = () => {
    const percent = progressPercent(step);
    bar.style.width = `${percent}%`;
    progress.setAttribute('aria-valuenow', String(percent));
    progress.setAttribute(
      'aria-valuetext',
      `Paso ${Math.min(step + 1, STEPS.length)} de ${STEPS.length}`,
    );
    prev.hidden = step === 0;

    if (step >= STEPS.length) {
      body.replaceChildren(
        el('p', { class: 'grounding__big', text: '🌿' }),
        el('p', {
          class: 'lead',
          text: 'Muy bien. Regresaste al momento presente. Respira profundo una vez más.',
        }),
      );
      next.textContent = 'Empezar de nuevo';
      return;
    }

    const s = STEPS[step];
    const inputs = Array.from({ length: s.cantidad }, (_, i) =>
      el('input', {
        class: 'grounding__input',
        type: 'text',
        'aria-label': `Cosa ${i + 1} que ${s.sentido}`,
        placeholder: `${i + 1}.`,
        autocomplete: 'off',
        maxlength: '60',
      }),
    );
    body.replaceChildren(
      el('p', { class: 'grounding__big', 'aria-hidden': 'true', text: `${s.icono} ${s.cantidad}` }),
      el('p', { class: 'lead', id: 'grounding-step', text: s.texto }),
      el('p', { class: 'hint', text: 'Puedes escribirlas o solo decirlas en voz baja.' }),
      el('div', { class: 'grounding__inputs' }, inputs),
    );
    next.textContent = step === STEPS.length - 1 ? 'Terminar' : 'Siguiente';
  };

  next.addEventListener('click', () => {
    step = step >= STEPS.length ? 0 : step + 1;
    render();
    body.querySelector('input, .lead')?.focus?.();
  });
  prev.addEventListener('click', () => {
    step = Math.max(0, step - 1);
    render();
  });

  render();
  return { getStep: () => step };
}
