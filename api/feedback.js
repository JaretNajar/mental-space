/** POST /api/feedback · Retroalimentación con validación, honeypot anti-spam y límite de envíos. */
import { guard, ok, fail, readBody, zodMessage, withErrors } from './_lib/http.js';
import { getSupabase, NOT_CONFIGURED } from './_lib/supabase.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { feedbackBody } from './_lib/schemas.js';

export const LIMIT = { route: 'feedback', max: 5, windowSeconds: 3600 };

export function createHandler({ getClient = getSupabase, rateLimit = checkRateLimit } = {}) {
  return withErrors(async (req, res) => {
    if (!guard(req, res, ['POST'])) return;
    const parsed = feedbackBody.safeParse(readBody(req));
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));

    // Honeypot: si un bot llenó el campo oculto, respondemos "ok" sin guardar nada.
    if (parsed.data.website) return ok(res, { received: true }, { status: 201 });

    const client = getClient();
    if (!client) return fail(res, 503, NOT_CONFIGURED);
    if (!(await rateLimit(client, req, LIMIT))) {
      return fail(res, 429, 'Ya enviaste varios comentarios. Intenta de nuevo en una hora.', {
        'Retry-After': '3600',
      });
    }

    const { message, rating, age_group } = parsed.data;
    const { error } = await client.from('feedback').insert({ message, rating, age_group });
    if (error) throw error;
    ok(res, { received: true }, { status: 201 });
  });
}

export default createHandler();
