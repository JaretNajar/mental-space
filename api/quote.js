/** GET /api/quote · Frase del día, determinista según la fecha (hora de la Ciudad de México). */
import { guard, ok, fail, withErrors } from './_lib/http.js';
import { getSupabase, NOT_CONFIGURED } from './_lib/supabase.js';

/** Número de día (desde 1970) en la zona horaria indicada. */
export function dayIndex(date = new Date(), timeZone = 'America/Mexico_City') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .split('-')
    .map(Number);
  return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86_400_000);
}

export function createHandler({ getClient = getSupabase, now = () => new Date() } = {}) {
  return withErrors(async (req, res) => {
    if (!guard(req, res, ['GET'])) return;
    const client = getClient();
    if (!client) return fail(res, 503, NOT_CONFIGURED);

    const { data, error } = await client.from('quotes').select('text, author').order('id');
    if (error) throw error;
    if (!data.length) return fail(res, 404, 'No hay frases registradas.');

    const quote = data[dayIndex(now()) % data.length];
    ok(res, { texto: quote.text, autor: quote.author }, { cacheSeconds: 600 });
  });
}

export default createHandler();
