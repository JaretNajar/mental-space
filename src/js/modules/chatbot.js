/**
 * Chatbot de apoyo emocional general. La IA se llama SOLO desde el servidor (/api/chat),
 * que primero revisa el mensaje con un filtro de crisis.
 * La conversación vive solo en memoria: no se guarda en el navegador ni en el servidor.
 */
import { el } from '../utils/dom.js';
import { renderHelpLines } from '../utils/helpLines.js';
import { sendChat } from '../services/api.js';

export const MESSAGE_MAX = 1000;
export const HISTORY_MAX = 10;

export const GREETING =
  'Hola. Estoy aquí para escucharte, explicarte las herramientas del sitio y orientarte ' +
  'hacia ayuda profesional. ¿Cómo te sientes hoy?';

/** Últimos turnos que se envían como contexto (los mensajes de crisis nunca se incluyen). */
export function trimHistory(history, max = HISTORY_MAX) {
  return history
    .filter((t) => !t.skip && !t.crisis)
    .slice(-max)
    .map(({ role, text }) => ({ role, text }));
}

export function renderMessage({ role, text, crisis = false }) {
  const item = el('li', { class: `chat__msg chat__msg--${role}` }, [
    el('span', {
      class: 'visually-hidden',
      text: role === 'user' ? 'Tú dijiste: ' : 'Asistente: ',
    }),
    el('p', { class: 'chat__bubble', text }),
  ]);
  if (crisis) item.append(renderHelpLines('Llama ahora, es gratis y confidencial:'));
  return item;
}

export function initChatbot(root = document, { send = sendChat } = {}) {
  const box = root.querySelector('[data-chat]');
  if (!box) return null;
  const form = box.querySelector('[data-chat-form]');
  const input = box.querySelector('[data-chat-input]');
  const list = box.querySelector('[data-chat-log]');
  const status = box.querySelector('[data-chat-status]');
  const counter = box.querySelector('[data-chat-counter]');
  const submit = form.querySelector('button[type="submit"]');
  let history = [];

  input.maxLength = MESSAGE_MAX;
  const updateCounter = () => (counter.textContent = `${input.value.length}/${MESSAGE_MAX}`);
  input.addEventListener('input', updateCounter);

  const add = (turn) => {
    list.append(renderMessage(turn));
    list.scrollTop = list.scrollHeight;
  };
  const reset = () => {
    history = [];
    list.replaceChildren();
    add({ role: 'assistant', text: GREETING });
    status.textContent = '';
  };

  // Enter envía; Shift + Enter hace salto de línea.
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message) {
      status.textContent = 'Escribe un mensaje antes de enviar.';
      return;
    }
    const context = trimHistory(history);
    const userTurn = { role: 'user', text: message };
    history.push(userTurn);
    add(userTurn);
    input.value = '';
    updateCounter();
    submit.disabled = true;
    box.setAttribute('aria-busy', 'true');
    status.textContent = 'El asistente está escribiendo…';
    try {
      const data = await send(message, context);
      const botTurn = { role: 'assistant', text: data.reply, crisis: Boolean(data.crisis) };
      if (botTurn.crisis) userTurn.skip = true; // no se reenvía como contexto
      history.push(botTurn);
      add(botTurn);
      status.textContent = '';
    } catch (error) {
      userTurn.skip = true; // un turno sin respuesta no sirve como contexto
      add({ role: 'assistant', text: error.message });
      status.textContent = '';
    } finally {
      submit.disabled = false;
      box.removeAttribute('aria-busy');
      input.focus();
    }
  });

  box.querySelector('[data-chat-clear]')?.addEventListener('click', () => {
    reset();
    input.focus();
  });

  updateCounter();
  reset();
  return { reset, getHistory: () => history };
}
