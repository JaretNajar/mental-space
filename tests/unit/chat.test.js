// @vitest-environment node
/**
 * Pruebas del chatbot: filtro de crisis, endpoint /api/chat y llamada a Gemini (todo simulado,
 * sin red ni claves).
 */
import { describe, it, expect, vi } from 'vitest';
import { createHandler, NOT_AVAILABLE } from '../../api/chat.js';
import { detectCrisis, normalize, CRISIS_REPLY } from '../../api/_lib/crisis.js';
import {
  askGemini,
  buildRequest,
  extractText,
  modelList,
  SYSTEM_PROMPT,
  toPlainText,
} from '../../api/_lib/gemini.js';

function call(handler, { method = 'POST', body, headers = {} } = {}) {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
    },
    end(b) {
      this.body = b ? JSON.parse(b) : null;
    },
  };
  const req = { method, body, headers: { host: 'mental-space-mu.vercel.app', ...headers } };
  return Promise.resolve(handler(req, res)).then(() => res);
}

const env = { GEMINI_API_KEY: 'clave-de-prueba' };
const allow = async () => true;

describe('filtro de crisis', () => {
  it('normaliza acentos, mayúsculas y signos', () => {
    expect(normalize('¡Me QUIERO morír!')).toBe('me quiero morir');
  });

  it.each([
    'me quiero morir',
    'Ya no quiero vivir',
    'estoy pensando en el SUICIDIO',
    'a veces pienso en suicidarme',
    'quiero quitarme la vida',
    'siento que estaría mejor muerta',
    'me corto los brazos',
    'quiero hacerme daño',
    'nadie me extrañaría',
    'I want to kill myself',
  ])('detecta riesgo en: "%s"', (text) => {
    expect(detectCrisis(text)).toBe(true);
  });

  it.each([
    'hola, me siento un poco triste',
    'tengo ansiedad por los exámenes',
    '¿cómo funciona la respiración guiada?',
    'me muero de risa con mi hermana',
    'quiero vivir mejor',
    '',
  ])('no marca como crisis: "%s"', (text) => {
    expect(detectCrisis(text)).toBe(false);
  });
});

describe('POST /api/chat', () => {
  it('con riesgo responde el mensaje fijo y las líneas SIN llamar a la IA', async () => {
    const ask = vi.fn();
    const res = await call(createHandler({ ask, env, getClient: () => null }), {
      body: { message: 'ya no quiero vivir' },
    });
    expect(ask).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
    expect(res.body.data.crisis).toBe(true);
    expect(res.body.data.reply).toBe(CRISIS_REPLY);
    expect(res.body.data.reply).toContain('911');
    expect(res.body.data.reply).toContain('800 911 2000');
    expect(res.body.data.reply).toContain('55 5259 8121');
    expect(res.body.data.lines.map((l) => l.tel)).toEqual(['911', '8009112000', '5552598121']);
  });

  it('el filtro de crisis funciona aunque no haya clave de IA', async () => {
    const res = await call(createHandler({ env: {}, getClient: () => null }), {
      body: { message: 'pienso en el suicidio' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.data.crisis).toBe(true);
  });

  it('sin riesgo llama a la IA con el historial y responde { ok, data, error }', async () => {
    const ask = vi.fn(async () => 'Te escucho. ¿Quieres probar la respiración guiada?');
    const history = [
      { role: 'assistant', text: 'Hola, ¿cómo te sientes?' },
      { role: 'user', text: 'Algo nervioso' },
    ];
    const res = await call(createHandler({ ask, env, getClient: () => null }), {
      body: { message: 'Tengo examen mañana', history },
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      data: { reply: 'Te escucho. ¿Quieres probar la respiración guiada?', crisis: false },
      error: null,
    });
    expect(ask).toHaveBeenCalledWith({
      apiKey: 'clave-de-prueba',
      history,
      message: 'Tengo examen mañana',
    });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('sin clave de IA responde 503 con un mensaje amable', async () => {
    const res = await call(createHandler({ env: {}, getClient: () => null }), {
      body: { message: 'hola' },
    });
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ ok: false, data: null, error: NOT_AVAILABLE });
  });

  it('si Gemini falla responde 502 sin filtrar detalles', async () => {
    const ask = async () => {
      throw new Error('Gemini respondió 500');
    };
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await call(createHandler({ ask, env, getClient: () => null }), {
      body: { message: 'hola' },
    });
    expect(res.statusCode).toBe(502);
    expect(res.body.error).toBe(NOT_AVAILABLE);
  });

  it('valida la entrada, el método y el límite de solicitudes', async () => {
    const h = createHandler({ ask: async () => 'ok', env, getClient: () => null });
    expect((await call(h, { body: { message: '' } })).statusCode).toBe(400);
    expect((await call(h, { body: { message: 'x'.repeat(1001) } })).statusCode).toBe(400);
    expect(
      (await call(h, { body: { message: 'hola', history: [{ role: 'system', text: 'x' }] } }))
        .statusCode,
    ).toBe(400);
    expect((await call(h, { method: 'GET' })).statusCode).toBe(405);
    expect(
      (await call(h, { body: { message: 'hola' }, headers: { origin: 'https://otro.com' } }))
        .statusCode,
    ).toBe(403);
    const limited = createHandler({
      ask: async () => 'ok',
      env,
      getClient: () => ({}),
      rateLimit: async () => false,
    });
    expect((await call(limited, { body: { message: 'hola' } })).statusCode).toBe(429);
    const okLimit = createHandler({
      ask: async () => 'ok',
      env,
      getClient: () => ({}),
      rateLimit: allow,
    });
    expect((await call(okLimit, { body: { message: 'hola' } })).statusCode).toBe(200);
  });
});

describe('Gemini', () => {
  it('el prompt de sistema limita el papel del bot', () => {
    expect(SYSTEM_PROMPT).toMatch(/No diagnosticas/);
    expect(SYSTEM_PROMPT).toMatch(/medicamentos/);
    expect(SYSTEM_PROMPT).toContain('800 911 2000');
  });

  it('arma la petición con instrucción de sistema, historial y mensaje', () => {
    const body = buildRequest([{ role: 'assistant', text: 'Hola' }], 'Me siento mal');
    expect(body.systemInstruction.parts[0].text).toBe(SYSTEM_PROMPT);
    expect(body.contents).toEqual([
      { role: 'model', parts: [{ text: 'Hola' }] },
      { role: 'user', parts: [{ text: 'Me siento mal' }] },
    ]);
  });

  it('extrae el texto e ignora las partes de pensamiento', () => {
    const payload = {
      candidates: [
        {
          content: {
            parts: [{ text: 'pensando', thought: true }, { text: 'Hola ' }, { text: 'ahí' }],
          },
        },
      ],
    };
    expect(extractText(payload)).toBe('Hola ahí');
    expect(extractText({})).toBe('');
  });

  it('quita el formato Markdown para mostrar texto plano', () => {
    expect(toPlainText('Usa la **respiración guiada** en *Herramientas*.')).toBe(
      'Usa la respiración guiada en Herramientas.',
    );
    expect(toPlainText('## Ideas\n* Descansa\n- Respira')).toBe('Ideas\n• Descansa\n• Respira');
  });

  it('GEMINI_MODEL va primero en la lista de modelos', () => {
    expect(modelList({ GEMINI_MODEL: 'mi-modelo' })[0]).toBe('mi-modelo');
    expect(modelList({}).length).toBeGreaterThan(0);
  });

  it('usa la clave en la cabecera y prueba el siguiente modelo si uno no existe', async () => {
    const fetchFn = vi.fn(async (url) =>
      url.includes('/a:')
        ? { ok: false, status: 404 }
        : {
            ok: true,
            status: 200,
            json: async () => ({ candidates: [{ content: { parts: [{ text: 'Hola' }] } }] }),
          },
    );
    const text = await askGemini({ apiKey: 'k', message: 'hola', models: ['a', 'b'], fetchFn });
    expect(text).toBe('Hola');
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(fetchFn.mock.calls[1][1].headers['x-goog-api-key']).toBe('k');
    expect(fetchFn.mock.calls[1][0]).toContain('/b:generateContent');
  });

  it('no reintenta con otros modelos ante un error que no es 404/429', async () => {
    const fetchFn = vi.fn(async () => ({ ok: false, status: 400 }));
    await expect(
      askGemini({ apiKey: 'k', message: 'hola', models: ['a', 'b'], fetchFn }),
    ).rejects.toThrow();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('una respuesta vacía o bloqueada cuenta como error', async () => {
    const fetchFn = async () => ({ ok: true, status: 200, json: async () => ({ candidates: [] }) });
    await expect(
      askGemini({ apiKey: 'k', message: 'hola', models: ['a'], fetchFn }),
    ).rejects.toThrow();
  });
});
