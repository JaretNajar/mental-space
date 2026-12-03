// @vitest-environment node
/**
 * Ejecuta db/schema.sql y db/seed.sql en un PostgreSQL en memoria (PGlite) para
 * comprobar que el SQL es válido antes de pegarlo en Supabase.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { buildSeed } from '../../scripts/generate-seed.js';

const dbDir = resolve(import.meta.dirname, '../../db');
const schema = readFileSync(resolve(dbDir, 'schema.sql'), 'utf8').replace(
  'create extension if not exists pgcrypto;',
  '', // gen_random_uuid() ya viene en PostgreSQL 13+
);
const seed = readFileSync(resolve(dbDir, 'seed.sql'), 'utf8');
let db;

beforeAll(async () => {
  db = new PGlite();
  await db.exec('create role anon; create role authenticated; create role service_role;');
  await db.exec(schema);
  await db.exec(schema); // se puede ejecutar dos veces
  await db.exec(seed);
  await db.exec(seed);
}, 30_000);

const count = async (table) =>
  (await db.query(`select count(*)::int as n from ${table}`)).rows[0].n;

const can = async (role, table, priv) =>
  (await db.query(`select has_table_privilege('${role}', '${table}', '${priv}') as ok`)).rows[0].ok;

describe('base de datos', () => {
  it('da permisos de tabla al servidor y solo lectura pública donde corresponde', async () => {
    for (const t of ['resources', 'content', 'quotes', 'mood_entries', 'feedback', 'rate_limits']) {
      expect(await can('service_role', t, 'SELECT')).toBe(true);
      expect(await can('service_role', t, 'INSERT')).toBe(true);
    }
    for (const t of ['resources', 'content', 'quotes']) {
      expect(await can('anon', t, 'SELECT')).toBe(true);
      expect(await can('anon', t, 'INSERT')).toBe(false);
    }
    for (const t of ['mood_entries', 'feedback', 'rate_limits']) {
      expect(await can('anon', t, 'SELECT')).toBe(false);
      expect(await can('authenticated', t, 'SELECT')).toBe(false);
    }
  });

  it('seed.sql está actualizado con los JSON (npm run db:seed)', () => {
    expect(seed).toBe(buildSeed());
  });

  it('carga recursos, contenido y frases sin duplicar', async () => {
    expect(await count('resources')).toBe(11);
    expect(await count('content')).toBe(8);
    expect(await count('quotes')).toBe(10);
  });

  it('RLS está activo en todas las tablas', async () => {
    const { rows } = await db.query(
      "select relname from pg_class where relkind = 'r' and relnamespace = 'public'::regnamespace and not relrowsecurity",
    );
    expect(rows).toEqual([]);
  });

  it('solo resources, content y quotes tienen lectura pública', async () => {
    const { rows } = await db.query(
      'select distinct tablename from pg_policies order by tablename',
    );
    expect(rows.map((r) => r.tablename)).toEqual(['content', 'quotes', 'resources']);
  });

  it('no inventa datos de Oaxaca: teléfonos y coordenadas pendientes quedan en null', async () => {
    const { rows } = await db.query("select phone, lat from resources where region <> 'nacional'");
    expect(rows.every((r) => r.phone === null && r.lat === null)).toBe(true);
  });

  it('el límite de solicitudes corta al pasar el máximo', async () => {
    const hit = async () =>
      (await db.query("select hit_rate_limit('prueba', 60, 2) as ok")).rows[0].ok;
    expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]);
  });

  it('mood_entries rechaza ánimos fuera de 1 a 5 y notas largas', async () => {
    const insert = (mood, note) =>
      db.query(
        'insert into mood_entries (anon_code, client_id, mood, note) values ($1, $2, $3, $4)',
        ['3f1c2b6a-8d4e-4f7a-9b2c-1a2b3c4d5e6f', String(Math.random()), mood, note],
      );
    await expect(insert(6, '')).rejects.toThrow();
    await expect(insert(3, 'x'.repeat(501))).rejects.toThrow();
    await expect(insert(3, 'bien')).resolves.toBeTruthy();
  });
});
