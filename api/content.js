/** GET /api/content?group=teen&topic=ansiedad · Contenido por grupo de edad. */
import { guard, ok, fail, getQuery, zodMessage, withErrors } from './_lib/http.js';
import { getSupabase, NOT_CONFIGURED } from './_lib/supabase.js';
import { contentQuery } from './_lib/schemas.js';

/** Convierte una fila de la base al mismo formato que src/data/contenido.json. */
export function toTopic(row) {
  return {
    slug: row.slug,
    categoria: row.topic,
    icono: row.icon,
    titulo: row.title,
    resumen: row.summary,
    body: row.body,
    age_groups: row.age_groups,
    sort_order: row.sort_order,
    fuente: { nombre: row.source_name, url: row.source_url },
  };
}

export function createHandler({ getClient = getSupabase } = {}) {
  return withErrors(async (req, res) => {
    if (!guard(req, res, ['GET'])) return;
    const parsed = contentQuery.safeParse(getQuery(req));
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const client = getClient();
    if (!client) return fail(res, 503, NOT_CONFIGURED);

    const { group, topic } = parsed.data;
    let query = client
      .from('content')
      .select(
        'slug, topic, icon, title, summary, body, source_name, source_url, age_groups, sort_order',
      )
      .order('sort_order');
    // Solo se recibe el GRUPO de edad, nunca la edad exacta.
    if (group) query = query.overlaps('age_groups', ['all', group]);
    if (topic) query = query.eq('slug', topic);
    const { data, error } = await query;
    if (error) throw error;

    ok(res, data.map(toTopic), { cacheSeconds: 3600 });
  });
}

export default createHandler();
