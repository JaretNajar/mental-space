/**
 * Interfaz del chatbot (jsdom). La API se simula: nada sale a la red.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { initChatbot, trimHistory, GREETING } from '../../src/js/modules/chatbot.js';

function mount() {
  document.body.innerHTML = `
    <div data-chat>
      <p>Soy un asistente automático, no un profesional.</p>
      <ol data-chat-log></ol>
      <form data-chat-form>
        <textarea data-chat-input></textarea>
        <span data-chat-counter></span>
        <button type="button" data-chat-clear>Borrar</button>
        <button type="submit">Enviar</button>
        <p data-chat-status></p>
      </form>
    </div>`;
  return document.body;
}

const flush = () => new Promise((r) => setTimeout(r, 0));

function sendText(root, text) {
  root.querySelector('[data-chat-input]').value = text;
  root.querySelector('[data-chat-form]').dispatchEvent(new Event('submit', { cancelable: true }));
}

describe('chatbot (interfaz)', () => {
  beforeEach(() => (document.body.innerHTML = ''));

  it('trimHistory quita los turnos de crisis y limita el tamaño', () => {
    const history = [
      { role: 'user', text: 'a', skip: true },
      { role: 'assistant', text: 'b', crisis: true },
      ...Array.from({ length: 12 }, (_, i) => ({ role: 'user', text: String(i) })),
    ];
    const out = trimHistory(history);
    expect(out).toHaveLength(10);
    expect(out[0]).toEqual({ role: 'user', text: '2' });
  });

  it('muestra el saludo, envía el mensaje y pinta la respuesta como texto', async () => {
    const root = mount();
    const send = vi.fn(async () => ({ reply: '<b>Hola</b>', crisis: false }));
    initChatbot(root, { send });
    expect(root.querySelector('[data-chat-log]').textContent).toContain(GREETING);
    sendText(root, 'Me siento nervioso');
    await flush();
    expect(send).toHaveBeenCalledWith('Me siento nervioso', []);
    const log = root.querySelector('[data-chat-log]');
    expect(log.textContent).toContain('Me siento nervioso');
    expect(log.querySelector('b')).toBeNull(); // nunca se interpreta HTML
    expect(log.textContent).toContain('<b>Hola</b>');
  });

  it('en una respuesta de crisis muestra las líneas de ayuda con enlaces para llamar', async () => {
    const root = mount();
    initChatbot(root, { send: async () => ({ reply: 'Mensaje fijo', crisis: true }) });
    sendText(root, 'algo');
    await flush();
    const links = [...root.querySelectorAll('a[href^="tel:"]')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['tel:911', 'tel:8009112000', 'tel:5552598121']);
  });

  it('si la API falla, muestra el error y el sitio sigue funcionando', async () => {
    const root = mount();
    initChatbot(root, {
      send: async () => {
        throw new Error('El asistente no está disponible en este momento.');
      },
    });
    sendText(root, 'hola');
    await flush();
    expect(root.querySelector('[data-chat-log]').textContent).toContain('no está disponible');
    expect(root.querySelector('button[type="submit"]').disabled).toBe(false);
  });

  it('no envía mensajes vacíos y "Borrar conversación" deja solo el saludo', async () => {
    const root = mount();
    const send = vi.fn(async () => ({ reply: 'ok', crisis: false }));
    initChatbot(root, { send });
    sendText(root, '   ');
    await flush();
    expect(send).not.toHaveBeenCalled();
    sendText(root, 'hola');
    await flush();
    root.querySelector('[data-chat-clear]').click();
    expect(root.querySelectorAll('[data-chat-log] li')).toHaveLength(1);
  });
});
