/**
 * Genera db/seed.sql a partir de los JSON de src/data (una sola fuente de verdad).
 * Uso: npm run db:seed
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = (file) => JSON.parse(readFileSync(resolve(root, 'src/data', file), 'utf8'));

/** Escapa un valor como literal de SQL. */
export function sql(value) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return `array[${value.map(sql).join(', ')}]::text[]`;
  if (typeof value === 'object') return `${sql(JSON.stringify(value))}::jsonb`;
  return `'${String(value).replace(/'/g, "''")}'`;
}

export function buildSeed() {
  const { recursos } = read('recursos.json');
  const { temas } = read('contenido.json');
  const { frases } = read('frases.json');

  const lines = [
    '-- =============================================================================',
    '-- Mental Space · Datos iniciales. GENERADO por scripts/generate-seed.js: no editar a mano.',
    '-- Cómo usarlo: Supabase > SQL Editor > pega este archivo > Run (después de schema.sql).',
    '-- Se puede ejecutar varias veces: actualiza los registros existentes.',
    '-- =============================================================================',
    '',
    '-- Recursos de ayuda',
  ];

  for (const r of recursos) {
    if (r.phone === null)
      lines.push(
        `-- TODO: verificar teléfono, dirección y coordenadas de "${r.name}" con datos oficiales`,
      );
    lines.push(
      `insert into resources (slug, name, type, phone, website, address, region, state, lat, lng, hours, is_24h, age_groups, note, verified_at) values (${[
        r.id,
        r.name,
        r.type,
        r.phone,
        r.website,
        r.address,
        r.region,
        r.state,
        r.lat,
        r.lng,
        r.hours,
        r.is_24h,
        r.age_groups,
        r.nota ?? null,
        r.verified_at,
      ]
        .map(sql)
        .join(', ')})`,
      '  on conflict (slug) do update set name = excluded.name, type = excluded.type, phone = excluded.phone, website = excluded.website, address = excluded.address, region = excluded.region, state = excluded.state, lat = excluded.lat, lng = excluded.lng, hours = excluded.hours, is_24h = excluded.is_24h, age_groups = excluded.age_groups, note = excluded.note, verified_at = excluded.verified_at;',
    );
  }

  lines.push('', '-- Contenido por tema y grupo de edad');
  for (const t of temas) {
    lines.push(
      `insert into content (slug, topic, icon, title, summary, body, source_name, source_url, age_groups, sort_order) values (${[
        t.slug,
        t.categoria,
        t.icono,
        t.titulo,
        t.resumen,
        t.body,
        t.fuente.nombre,
        t.fuente.url,
        t.age_groups,
        t.sort_order,
      ]
        .map(sql)
        .join(', ')})`,
      '  on conflict (slug) do update set topic = excluded.topic, icon = excluded.icon, title = excluded.title, summary = excluded.summary, body = excluded.body, source_name = excluded.source_name, source_url = excluded.source_url, age_groups = excluded.age_groups, sort_order = excluded.sort_order;',
    );
  }

  lines.push('', '-- Frases del día (se reemplazan completas)', 'delete from quotes;');
  frases.forEach((f, i) => {
    lines.push(
      `insert into quotes (id, text, author) values (${i + 1}, ${sql(f.texto)}, ${sql(f.autor)});`,
    );
  });
  lines.push(`select setval('quotes_id_seq', ${frases.length});`, '');
  return lines.join('\n');
}

if (process.argv[1] === import.meta.filename) {
  writeFileSync(resolve(root, 'db/seed.sql'), buildSeed());
  console.log('db/seed.sql generado.');
}
