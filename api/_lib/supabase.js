/**
 * Cliente de Supabase SOLO para el servidor. Usa la service_role key desde variables
 * de entorno; esta clave nunca llega al navegador. Si faltan las variables regresa null
 * y las funciones responden 503 (el sitio sigue funcionando con sus datos locales).
 */
import { createClient } from '@supabase/supabase-js';

let cached = null;

export function getSupabase(env = process.env) {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  if (!cached) {
    cached = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cached;
}

export const NOT_CONFIGURED = 'El servicio todavía no está configurado. Se usan los datos locales.';
