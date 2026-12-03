/**
 * Cliente de la API con manejo de errores y respaldo offline.
 * Si la API no responde (sin internet, servidor sin configurar o en `npm run dev`),
 * se usan los JSON locales de src/data para que el sitio siga funcionando.
 */
import contenidoLocal from '../../data/contenido.json';
import frasesLocal from '../../data/frases.json';
import recursosLocal from '../../data/recursos.json';
import { quoteOfDay } from '../modules/home.js';
import { isForGroup } from '../utils/text.js';

export const API_BASE = '/api';
const TIMEOUT_MS = 5000;

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

/** fetch con tiempo límite; regresa `data` si { ok: true }, si no lanza ApiError. */
export async function request(
  path,
  { method = 'GET', body, timeout = TIMEOUT_MS, fetchFn = fetch } = {},
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetchFn(`${API_BASE}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      throw new ApiError('La respuesta del servidor no es válida.', response.status);
    }
    if (!response.ok || !payload?.ok) {
      throw new ApiError(payload?.error || 'No se pudo completar la solicitud.', response.status);
    }
    return payload.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === 'AbortError')
      throw new ApiError('El servidor tardó demasiado en responder.');
    throw new ApiError('No hay conexión con el servidor.');
  } finally {
    clearTimeout(timer);
  }
}

/** Intenta la API y, si falla, usa el respaldo local. Indica de dónde vinieron los datos. */
async function withFallback(remote, local) {
  try {
    return { data: await remote(), source: 'api' };
  } catch {
    return { data: local(), source: 'local' };
  }
}

export function getContent({ group = null, fetchFn } = {}) {
  const params = new URLSearchParams(group ? { group } : {});
  return withFallback(
    () => request(`/content?${params}`, { fetchFn }),
    () => contenidoLocal.temas.filter((t) => isForGroup(t.age_groups, group)),
  );
}

export function getQuote({ fetchFn } = {}) {
  return withFallback(
    () => request('/quote', { fetchFn }),
    () => quoteOfDay(frasesLocal.frases),
  );
}

export function getResources({ region, type, fetchFn } = {}) {
  const params = new URLSearchParams();
  if (region) params.set('region', region);
  if (type) params.set('type', type);
  return withFallback(
    () => request(`/resources?${params}`, { fetchFn }),
    () =>
      recursosLocal.recursos.filter(
        (r) => (!region || r.region === region) && (!type || r.type === type),
      ),
  );
}

/* Estas operaciones no tienen respaldo: si fallan, se le explica al usuario. */
export const sendFeedback = (body, opts) => request('/feedback', { method: 'POST', body, ...opts });
export const getMoodRemote = (code, opts) =>
  request(`/mood?code=${encodeURIComponent(code)}`, opts);
export const postMoodRemote = (code, entries, opts) =>
  request(`/mood?code=${encodeURIComponent(code)}`, { method: 'POST', body: { entries }, ...opts });
export const deleteMoodRemote = (code, opts) =>
  request(`/mood?code=${encodeURIComponent(code)}`, { method: 'DELETE', ...opts });
/** El chatbot tarda más que el resto (la IA genera la respuesta), por eso su tiempo límite es mayor. */
export const sendChat = (message, history, opts) =>
  request('/chat', { method: 'POST', body: { message, history }, timeout: 25000, ...opts });
