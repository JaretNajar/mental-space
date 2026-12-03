// @vitest-environment node
/**
 * Pruebas de las funciones /api con un cliente de Supabase simulado (sin red ni claves).
 */
import { describe, it, expect } from 'vitest';
import { createHandler as resources } from '../../api/resources.js';
import { createHandler as content, toTopic } from '../../api/content.js';
import { createHandler as quote, dayIndex } from '../../api/quote.js';
import { createHandler as mood } from '../../api/mood.js';
import { createHandler as feedback } from '../../api/feedback.js';
import { isAllowedOrigin } from '../../api/_lib/http.js';
import { rateKey } from '../../api/_lib/rateLimit.js';

const CODE = '3f1c2b6a-8d4e-4f7a-9b2c-1a2b3c4d5e6f';

function fakeClient(tables = {}) {
  const calls = [];
  return {
    calls,
    from(table) {
      const builder = {
        then(resolve) {
          resolve({ data: tables[table] ?? [], error: null });
        },
      };
      for (const method of ['select', 'order', 'eq', 'overlaps', 'upsert', 'insert', 'delete']) {
        builder[method] = (...args) => {
          calls.push({ table, method, args });
          return builder;
        };
      }
      return builder;
    },
  };
}

function call(handler, { method = 'GET', query = {}, body, headers = {} } = {}) {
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
  const req = { method, query, body, headers: { host: 'mental-space-mu.vercel.app', ...headers } };
  return Promise.resolve(handler(req, res)).then(() => res);
}

const allow = async () => true;
const deny = async () => false;

describe('respuestas comunes', () => {
  it('sin variables de entorno responde 503 (el sitio usa datos locales)', async () => {
    const res = await call(resources({ getClient: () => null }));
    expect(res.statusCode).toBe(503);
    expect(res.body).toMatchObject({ ok: false, data: null });
  });

  it('rechaza métodos no permitidos con 405', async () => {
    const res = await call(resources({ getClient: () => fakeClient() }), { method: 'DELETE' });
    expect(res.statusCode).toBe(405);
    expect(res.headers.allow).toBe('GET');
  });

  it('CORS: acepta el propio dominio y rechaza otros', async () => {
    expect(
      isAllowedOrigin({
        headers: {
          origin: 'https://mental-space-mu.vercel.app',
          host: 'mental-space-mu.vercel.app',
        },
      }),
    ).toBe(true);
    const res = await call(resources({ getClient: () => fakeClient() }), {
      headers: { origin: 'https://sitio-malo.com' },
    });
    expect(res.statusCode).toBe(403);
  });

  it('agrega X-Content-Type-Options', async () => {
    const res = await call(
      quote({ getClient: () => fakeClient({ quotes: [{ text: 'a', author: 'b' }] }) }),
    );
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('la IP se guarda como hash, nunca en claro', () => {
    const key = rateKey({ headers: { 'x-forwarded-for': '201.10.10.10, 10.0.0.1' } }, 'mood');
    expect(key).toMatch(/^[a-f0-9]{64}$/);
    expect(key).not.toContain('201.10');
  });
});

describe('GET /api/resources y /api/content', () => {
  it('valida la región con Zod', async () => {
    const res = await call(resources({ getClient: () => fakeClient() }), {
      query: { region: 'marte' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('filtra por región y tipo', async () => {
    const client = fakeClient({ resources: [{ slug: 'x', name: 'X', note: null }] });
    const res = await call(resources({ getClient: () => client }), {
      query: { region: 'istmo', type: 'linea' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.data[0].id).toBe('x');
    expect(client.calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([
      ['region', 'istmo'],
      ['type', 'linea'],
    ]);
  });

  it('el contenido se filtra por GRUPO (nunca por edad exacta)', async () => {
    const client = fakeClient({ content: [] });
    const res = await call(content({ getClient: () => client }), { query: { group: 'teen' } });
    expect(res.statusCode).toBe(200);
    expect(client.calls.find((c) => c.method === 'overlaps').args).toEqual([
      'age_groups',
      ['all', 'teen'],
    ]);
    const bad = await call(content({ getClient: () => client }), { query: { group: '15' } });
    expect(bad.statusCode).toBe(400);
  });

  it('convierte las filas al formato de contenido.json', () => {
    const topic = toTopic({
      slug: 's',
      topic: 'emociones',
      icon: 'i',
      title: 't',
      summary: 'r',
      body: {},
      source_name: 'OMS',
      source_url: 'https://who.int',
      age_groups: ['all'],
      sort_order: 1,
    });
    expect(topic).toMatchObject({
      slug: 's',
      categoria: 'emociones',
      titulo: 't',
      fuente: { nombre: 'OMS' },
    });
  });
});

describe('GET /api/quote', () => {
  it('la frase es la misma todo el día en la Ciudad de México', async () => {
    const quotes = [
      { text: 'uno', author: 'MS' },
      { text: 'dos', author: 'MS' },
    ];
    const at = (iso) =>
      call(quote({ getClient: () => fakeClient({ quotes }), now: () => new Date(iso) }));
    const morning = await at('2026-12-03T14:00:00Z'); // 8:00 en CDMX
    const night = await at('2026-12-04T05:00:00Z'); // 23:00 del mismo día en CDMX
    expect(morning.body.data.texto).toBe(night.body.data.texto);
    expect(dayIndex(new Date('2026-12-04T07:00:00Z'))).toBe(
      dayIndex(new Date('2026-12-03T14:00:00Z')) + 1,
    );
  });
});

describe('/api/mood', () => {
  it('rechaza códigos que no son UUID', async () => {
    const res = await call(mood({ getClient: () => fakeClient(), rateLimit: allow }), {
      query: { code: '123' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('guarda entradas vinculadas solo al código', async () => {
    const client = fakeClient();
    const res = await call(mood({ getClient: () => client, rateLimit: allow }), {
      method: 'POST',
      query: { code: CODE },
      body: {
        entries: [
          {
            id: 'a1',
            mood: 4,
            emotion: 'Contento/a',
            note: 'hola',
            createdAt: '2026-12-03T10:00:00.000Z',
          },
        ],
      },
    });
    expect(res.statusCode).toBe(201);
    const upsert = client.calls.find((c) => c.method === 'upsert');
    expect(upsert.args[0][0]).toMatchObject({ anon_code: CODE, client_id: 'a1', mood: 4 });
  });

  it('valida el ánimo y el largo de la nota', async () => {
    const res = await call(mood({ getClient: () => fakeClient(), rateLimit: allow }), {
      method: 'POST',
      query: { code: CODE },
      body: { entries: [{ id: 'a1', mood: 9, note: 'x'.repeat(600) }] },
    });
    expect(res.statusCode).toBe(400);
  });

  it('responde 429 al pasar el límite', async () => {
    const res = await call(mood({ getClient: () => fakeClient(), rateLimit: deny }), {
      query: { code: CODE },
    });
    expect(res.statusCode).toBe(429);
    expect(res.headers['retry-after']).toBe('600');
  });

  it('DELETE borra todo lo del código', async () => {
    const client = fakeClient();
    const res = await call(mood({ getClient: () => client, rateLimit: allow }), {
      method: 'DELETE',
      query: { code: CODE },
    });
    expect(res.body.data.deleted).toBe(true);
    expect(client.calls.find((c) => c.method === 'eq').args).toEqual(['anon_code', CODE]);
  });
});

describe('POST /api/feedback', () => {
  it('guarda un comentario válido', async () => {
    const client = fakeClient();
    const res = await call(feedback({ getClient: () => client, rateLimit: allow }), {
      method: 'POST',
      body: JSON.stringify({ message: 'Me gustó mucho', rating: 5, age_group: 'young' }),
    });
    expect(res.statusCode).toBe(201);
    expect(client.calls.find((c) => c.method === 'insert').args[0]).toEqual({
      message: 'Me gustó mucho',
      rating: 5,
      age_group: 'young',
    });
  });

  it('honeypot: si un bot llena el campo oculto, no se guarda nada', async () => {
    const client = fakeClient();
    const res = await call(feedback({ getClient: () => client, rateLimit: allow }), {
      method: 'POST',
      body: { message: 'spam spam', website: 'http://spam.com' },
    });
    expect(res.statusCode).toBe(201);
    expect(client.calls).toHaveLength(0);
  });

  it('rechaza mensajes vacíos, JSON roto y demasiados envíos', async () => {
    const h = feedback({ getClient: () => fakeClient(), rateLimit: allow });
    expect((await call(h, { method: 'POST', body: { message: '' } })).statusCode).toBe(400);
    expect((await call(h, { method: 'POST', body: '{roto' })).statusCode).toBe(400);
    const limited = feedback({ getClient: () => fakeClient(), rateLimit: deny });
    expect(
      (await call(limited, { method: 'POST', body: { message: 'Hola qué tal' } })).statusCode,
    ).toBe(429);
  });
});
