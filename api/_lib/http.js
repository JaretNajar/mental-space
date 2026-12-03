/**
 * Utilidades HTTP compartidas por las funciones /api (Vercel Serverless Functions).
 * Todas las respuestas tienen la forma { ok, data, error }.
 */
export const MAX_BODY_BYTES = 16 * 1024;

export function send(res, status, payload, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(JSON.stringify(payload));
}

export function ok(res, data, { status = 200, cacheSeconds = 0 } = {}) {
  const cache = cacheSeconds
    ? `public, s-maxage=${cacheSeconds}, stale-while-revalidate=${cacheSeconds * 4}`
    : 'no-store';
  send(res, status, { ok: true, data, error: null }, { 'Cache-Control': cache });
}

export function fail(res, status, message, extraHeaders = {}) {
  send(
    res,
    status,
    { ok: false, data: null, error: message },
    { 'Cache-Control': 'no-store', ...extraHeaders },
  );
}

/** Orígenes permitidos: el propio dominio y los de ALLOWED_ORIGIN (separados por comas). */
export function isAllowedOrigin(req, env = process.env) {
  const origin = req.headers?.origin;
  if (!origin) return true; // misma página o petición del servidor
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (originHost === host) return true;
  const allowed = (env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return allowed.includes(origin);
}

/**
 * Aplica CORS y valida el método. Regresa true si la petición puede continuar.
 * Si ya respondió (OPTIONS, origen o método no permitido), regresa false.
 */
export function guard(req, res, methods) {
  const origin = req.headers?.origin;
  res.setHeader('Vary', 'Origin');
  if (!isAllowedOrigin(req)) {
    fail(res, 403, 'Origen no permitido.');
    return false;
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', [...methods, 'OPTIONS'].join(', '));
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return false;
  }
  if (!methods.includes(req.method)) {
    fail(res, 405, 'Método no permitido.', { Allow: methods.join(', ') });
    return false;
  }
  return true;
}

/** Lee el cuerpo JSON de forma segura (Vercel a veces ya lo trae como objeto). */
export function readBody(req) {
  const length = Number(req.headers?.['content-length'] || 0);
  if (length > MAX_BODY_BYTES) throw new HttpError(413, 'El mensaje es demasiado grande.');
  const body = req.body;
  if (body === undefined || body === null || body === '') return {};
  if (typeof body === 'object' && !Buffer.isBuffer(body)) return body;
  try {
    return JSON.parse(String(body));
  } catch {
    throw new HttpError(400, 'El cuerpo de la petición no es JSON válido.');
  }
}

export function getClientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (forwarded) return String(forwarded).split(',')[0].trim();
  return req.headers?.['x-real-ip'] || req.socket?.remoteAddress || 'desconocida';
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Convierte un error de Zod en un mensaje corto en español. */
export function zodMessage(error) {
  const issue = error.issues?.[0];
  if (!issue) return 'Datos no válidos.';
  const field = issue.path.join('.') || 'datos';
  return `Dato no válido en "${field}".`;
}

/** Envuelve un handler para responder 500 sin filtrar detalles internos. */
export function withErrors(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof HttpError) return fail(res, error.status, error.message);
      console.error('[api]', error);
      return fail(res, 500, 'Ocurrió un error en el servidor. Intenta más tarde.');
    }
  };
}

/** Parámetros de la URL (Vercel ya los da en req.query; si no, se leen de req.url). */
export function getQuery(req) {
  if (req.query && typeof req.query === 'object') return req.query;
  const url = new URL(req.url || '/', 'http://localhost');
  return Object.fromEntries(url.searchParams);
}
