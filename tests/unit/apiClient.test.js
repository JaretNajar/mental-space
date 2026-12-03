import { describe, it, expect } from 'vitest';
import { request, getContent, getQuote, getResources } from '../../src/js/services/api.js';
import { mergeEntries, isValidCode } from '../../src/js/modules/moodSync.js';
import { validateFeedback } from '../../src/js/pages/acerca.js';

const jsonResponse = (status, payload) => async () => ({
  ok: status < 400,
  status,
  json: async () => payload,
});

describe('services/api.js', () => {
  it('regresa data cuando la API responde { ok: true }', async () => {
    const data = await request('/quote', {
      fetchFn: jsonResponse(200, { ok: true, data: { texto: 'hola' } }),
    });
    expect(data).toEqual({ texto: 'hola' });
  });

  it('lanza ApiError con el mensaje del servidor', async () => {
    await expect(
      request('/feedback', {
        fetchFn: jsonResponse(429, { ok: false, error: 'Demasiadas solicitudes' }),
      }),
    ).rejects.toThrow('Demasiadas solicitudes');
  });

  it('sin internet usa el contenido local filtrado por grupo', async () => {
    const offline = async () => {
      throw new TypeError('Failed to fetch');
    };
    const { data, source } = await getContent({ group: 'teen', fetchFn: offline });
    expect(source).toBe('local');
    expect(data.map((t) => t.slug)).toContain('ciberacoso');
    expect(data.map((t) => t.slug)).not.toContain('burnout');
  });

  it('si la API no está configurada (503) usa la frase local', async () => {
    const { data, source } = await getQuote({
      fetchFn: jsonResponse(503, { ok: false, error: 'x' }),
    });
    expect(source).toBe('local');
    expect(data.texto.length).toBeGreaterThan(5);
  });

  it('los recursos locales incluyen la Línea de la Vida', async () => {
    const { data } = await getResources({ region: 'nacional', fetchFn: jsonResponse(503, {}) });
    expect(data.some((r) => r.phone === '800 911 2000')).toBe(true);
  });
});

describe('sincronización y retroalimentación', () => {
  it('valida el código UUID', () => {
    expect(isValidCode('3f1c2b6a-8d4e-4f7a-9b2c-1a2b3c4d5e6f')).toBe(true);
    expect(isValidCode('hola')).toBe(false);
  });

  it('une entradas sin duplicar', () => {
    const a = { id: '1', createdAt: '2026-12-01T00:00:00Z' };
    const b = { id: '2', createdAt: '2026-12-02T00:00:00Z' };
    expect(mergeEntries([b], [a, b]).map((e) => e.id)).toEqual(['1', '2']);
  });

  it('valida el comentario antes de enviarlo', () => {
    expect(validateFeedback({ message: '  ' })).toMatch(/al menos/);
    expect(validateFeedback({ message: 'Muy útil' })).toBeNull();
  });
});
