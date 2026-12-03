/** GET /api/resources?region=istmo&type=linea · Recursos de ayuda filtrados. */
import { guard, ok, fail, getQuery, zodMessage, withErrors } from './_lib/http.js';
import { getSupabase, NOT_CONFIGURED } from './_lib/supabase.js';
import { resourcesQuery } from './_lib/schemas.js';

const FIELDS =
  'slug, name, type, phone, website, address, region, state, lat, lng, hours, is_24h, age_groups, note, verified_at';

export function createHandler({ getClient = getSupabase } = {}) {
  return withErrors(async (req, res) => {
    if (!guard(req, res, ['GET'])) return;
    const parsed = resourcesQuery.safeParse(getQuery(req));
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    const client = getClient();
    if (!client) return fail(res, 503, NOT_CONFIGURED);

    let query = client.from('resources').select(FIELDS).order('region').order('name');
    if (parsed.data.region) query = query.eq('region', parsed.data.region);
    if (parsed.data.type) query = query.eq('type', parsed.data.type);
    const { data, error } = await query;
    if (error) throw error;

    ok(
      res,
      data.map(({ slug, note, ...rest }) => ({ id: slug, nota: note, ...rest })),
      { cacheSeconds: 3600 },
    );
  });
}

export default createHandler();
