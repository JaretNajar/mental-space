/**
 * Límite de solicitudes por IP usando la tabla rate_limits de Supabase (función hit_rate_limit).
 * La IP se convierte en un hash SHA-256: nunca se guarda en claro.
 */
import { createHash } from 'node:crypto';
import { getClientIp } from './http.js';

export function rateKey(req, route, salt = process.env.RATE_LIMIT_SALT || 'mental-space') {
  return createHash('sha256')
    .update(`${salt}:${route}:${getClientIp(req)}`)
    .digest('hex');
}

/** Regresa true si la petición está dentro del límite. Si la base falla, deja pasar (fail-open). */
export async function checkRateLimit(client, req, { route, max, windowSeconds }) {
  const { data, error } = await client.rpc('hit_rate_limit', {
    p_key: rateKey(req, route),
    p_window_seconds: windowSeconds,
    p_max: max,
  });
  if (error) {
    console.error('[rate-limit]', error.message);
    return true;
  }
  return data !== false;
}
