/**
 * GET/POST/DELETE /api/mood?code=<uuid> · Sincronización anónima del diario de ánimo.
 * El código UUID es la única "llave": no hay correo, nombre ni contraseña.
 */
import { guard, ok, fail, getQuery, readBody, zodMessage, withErrors } from './_lib/http.js';
import { getSupabase, NOT_CONFIGURED } from './_lib/supabase.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { moodCode, moodPostBody } from './_lib/schemas.js';

export const LIMIT = { route: 'mood', max: 30, windowSeconds: 600 };

export function createHandler({ getClient = getSupabase, rateLimit = checkRateLimit } = {}) {
  return withErrors(async (req, res) => {
    if (!guard(req, res, ['GET', 'POST', 'DELETE'])) return;
    const parsedCode = moodCode.safeParse({ code: getQuery(req).code });
    if (!parsedCode.success) return fail(res, 400, 'El código de sincronización no es válido.');
    const { code } = parsedCode.data;

    const client = getClient();
    if (!client) return fail(res, 503, NOT_CONFIGURED);
    if (!(await rateLimit(client, req, LIMIT))) {
      return fail(res, 429, 'Demasiadas solicitudes. Espera unos minutos.', {
        'Retry-After': '600',
      });
    }

    if (req.method === 'GET') {
      const { data, error } = await client
        .from('mood_entries')
        .select('client_id, mood, emotion, note, created_at')
        .eq('anon_code', code)
        .order('created_at');
      if (error) throw error;
      return ok(
        res,
        data.map((r) => ({
          id: r.client_id,
          mood: r.mood,
          emotion: r.emotion ?? '',
          note: r.note ?? '',
          createdAt: new Date(r.created_at).toISOString(),
        })),
      );
    }

    if (req.method === 'POST') {
      const parsed = moodPostBody.safeParse(readBody(req));
      if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));
      const rows = parsed.data.entries.map((e) => ({
        anon_code: code,
        client_id: e.id,
        mood: e.mood,
        emotion: e.emotion,
        note: e.note,
        created_at: e.createdAt ?? new Date().toISOString(),
      }));
      const { error } = await client
        .from('mood_entries')
        .upsert(rows, { onConflict: 'anon_code,client_id' });
      if (error) throw error;
      return ok(res, { saved: rows.length }, { status: 201 });
    }

    // DELETE: borra todo lo asociado a este código.
    const { error } = await client.from('mood_entries').delete().eq('anon_code', code);
    if (error) throw error;
    return ok(res, { deleted: true });
  });
}

export default createHandler();
