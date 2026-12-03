/** Página Acerca de: formulario de retroalimentación (POST /api/feedback). */
import { sendFeedback } from '../services/api.js';
import { getStoredGroup } from '../modules/ageGate.js';
import { initReveal } from '../modules/reveal.js';

export const MESSAGE_MIN = 3;
export const MESSAGE_MAX = 1000;

export function validateFeedback({ message = '' }) {
  const text = message.trim();
  if (text.length < MESSAGE_MIN) return 'Escribe un comentario de al menos 3 caracteres.';
  if (text.length > MESSAGE_MAX)
    return `El comentario puede tener hasta ${MESSAGE_MAX} caracteres.`;
  return null;
}

export function initFeedback(root = document, send = sendFeedback) {
  const form = root.querySelector('[data-feedback]');
  if (!form) return;
  const message = form.querySelector('[data-feedback-message]');
  const counter = form.querySelector('[data-feedback-counter]');
  const status = form.querySelector('[data-feedback-status]');
  const submit = form.querySelector('[data-feedback-submit]');

  message.addEventListener('input', () => {
    counter.textContent = `${message.value.length}/${MESSAGE_MAX}`;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const body = {
      message: String(data.get('message') ?? ''),
      rating: data.get('rating') ? Number(data.get('rating')) : undefined,
      age_group: getStoredGroup() ?? undefined, // solo el grupo, nunca la edad
      website: String(data.get('website') ?? ''),
    };
    const error = validateFeedback(body);
    if (error) {
      status.textContent = error;
      message.setAttribute('aria-invalid', 'true');
      message.focus();
      return;
    }
    message.removeAttribute('aria-invalid');
    submit.disabled = true;
    status.textContent = 'Enviando…';
    try {
      await send(body);
      form.reset();
      counter.textContent = `0/${MESSAGE_MAX}`;
      status.textContent = '¡Gracias! Recibimos tu comentario.';
    } catch (err) {
      status.textContent = `No se pudo enviar: ${err.message}`;
    } finally {
      submit.disabled = false;
    }
  });
}

initFeedback();
initReveal();
