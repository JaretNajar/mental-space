/**
 * POST /api/chat · Chatbot de apoyo emocional general (SPEC.md, regla 9.8).
 *
 * 1. Valida el mensaje con Zod.
 * 2. Filtro de crisis ANTES de la IA: si hay señales de riesgo, no se llama a Gemini y se
 *    responde con un mensaje fijo y las líneas 911, Línea de la Vida y SAPTEL.
 * 3. Límite de solicitudes por IP (Supabase).
 * 4. Llama a Gemini desde el servidor. Si no hay clave o Gemini falla, responde con un
 *    mensaje amable y el resto del sitio sigue funcionando.
 *
 * No se guardan las conversaciones: el historial corto viaja en cada petición desde el
 * navegador y aquí solo se usa en memoria.
 */
import { guard, ok, fail, readBody, zodMessage, withErrors } from './_lib/http.js';
import { getSupabase } from './_lib/supabase.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { chatBody } from './_lib/schemas.js';
import { detectCrisis, CRISIS_REPLY, CRISIS_LINES } from './_lib/crisis.js';
import { askGemini } from './_lib/gemini.js';

export const LIMIT = { route: 'chat', max: 20, windowSeconds: 600 };

export const NOT_AVAILABLE =
  'El asistente no está disponible en este momento. Mientras tanto, puedes usar las ' +
  'herramientas de esta página o, si lo necesitas, llamar a la Línea de la Vida al 800 911 2000.';

export function createHandler({
  getClient = getSupabase,
  rateLimit = checkRateLimit,
  ask = askGemini,
  env = process.env,
} = {}) {
  return withErrors(async (req, res) => {
    if (!guard(req, res, ['POST'])) return;
    const parsed = chatBody.safeParse(readBody(req));
    if (!parsed.success) return fail(res, 400, zodMessage(parsed.error));
    const { message, history } = parsed.data;

    // Filtro de crisis: va primero, ni siquiera depende de la clave ni del límite.
    if (detectCrisis(message)) {
      return ok(res, { reply: CRISIS_REPLY, crisis: true, lines: CRISIS_LINES });
    }

    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) return fail(res, 503, NOT_AVAILABLE);

    const client = getClient();
    if (client && !(await rateLimit(client, req, LIMIT))) {
      return fail(res, 429, 'Enviaste muchos mensajes seguidos. Espera unos minutos.', {
        'Retry-After': String(LIMIT.windowSeconds),
      });
    }

    let reply;
    try {
      reply = await ask({ apiKey, history, message });
    } catch (error) {
      console.error('[chat]', error.message); // nunca se registra el mensaje de la persona
      return fail(res, 502, NOT_AVAILABLE);
    }
    ok(res, { reply, crisis: false });
  });
}

export default createHandler();
