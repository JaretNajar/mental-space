/**
 * Sincronización anónima del diario (opcional). Se genera un código aleatorio (UUID) que
 * funciona como llave: con él se suben y se traen las entradas desde otro dispositivo.
 * No se pide correo ni contraseña.
 */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidCode(code) {
  return UUID_RE.test(String(code ?? '').trim());
}

export function newCode() {
  return crypto.randomUUID();
}

/** Une entradas locales y remotas sin duplicar (por id). */
export function mergeEntries(local, remote) {
  const byId = new Map(local.map((e) => [e.id, e]));
  for (const entry of remote) if (!byId.has(entry.id)) byId.set(entry.id, entry);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
