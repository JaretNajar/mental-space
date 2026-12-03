/**
 * Diario de ánimo. Las entradas se guardan SOLO en este dispositivo (localStorage, ms_mood).
 * Aquí está la lógica pura (validar, agrupar por día, rachas y CSV); la interfaz está en
 * pages/herramientas.js.
 */

export const MOOD_LABELS = { 1: 'Muy mal', 2: 'Mal', 3: 'Regular', 4: 'Bien', 5: 'Muy bien' };
export const MOOD_EMOJI = { 1: '😢', 2: '😟', 3: '😐', 4: '🙂', 5: '😄' };
export const EMOTIONS = [
  'Tranquilo/a',
  'Contento/a',
  'Agradecido/a',
  'Cansado/a',
  'Ansioso/a',
  'Estresado/a',
  'Triste',
  'Enojado/a',
  'Solo/a',
];
export const NOTE_MAX = 500;

/** Fecha local en formato AAAA-MM-DD (no UTC, para que el día no cambie a las 6 pm). */
export function dayKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function validateEntry({ mood, emotion = '', note = '' }) {
  const errors = [];
  const value = Number(mood);
  if (!Number.isInteger(value) || value < 1 || value > 5)
    errors.push('Elige cómo te sientes (1 a 5).');
  if (emotion && !EMOTIONS.includes(emotion)) errors.push('Elige una emoción de la lista.');
  if (String(note).length > NOTE_MAX)
    errors.push(`La nota puede tener hasta ${NOTE_MAX} caracteres.`);
  return errors;
}

export function createEntry({ mood, emotion = '', note = '' }, now = new Date()) {
  const errors = validateEntry({ mood, emotion, note });
  if (errors.length) throw new Error(errors.join(' '));
  return {
    id:
      globalThis.crypto?.randomUUID?.() ??
      `${now.getTime()}-${Math.random().toString(16).slice(2)}`,
    mood: Number(mood),
    emotion,
    note: String(note).trim(),
    createdAt: now.toISOString(),
  };
}

/** Limpia datos guardados: descarta entradas dañadas o modificadas a mano. */
export function sanitizeEntries(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(
    (e) =>
      e &&
      Number.isInteger(e.mood) &&
      e.mood >= 1 &&
      e.mood <= 5 &&
      !Number.isNaN(Date.parse(e.createdAt)) &&
      typeof (e.note ?? '') === 'string',
  );
}

/** Promedio de ánimo por día para los últimos `days` días (null si ese día no hay registro). */
export function dailySeries(entries, days, today = new Date()) {
  const byDay = new Map();
  for (const e of entries) {
    const key = dayKey(e.createdAt);
    const bucket = byDay.get(key) ?? [];
    bucket.push(e.mood);
    byDay.set(key, bucket);
  }
  const labels = [];
  const values = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const moods = byDay.get(dayKey(d));
    labels.push(
      days <= 7
        ? d.toLocaleDateString('es-MX', { weekday: 'short' })
        : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
    );
    values.push(
      moods ? Math.round((moods.reduce((a, b) => a + b, 0) / moods.length) * 10) / 10 : null,
    );
  }
  return { labels, values };
}

/** Días seguidos con al menos un registro, contando hasta hoy (o hasta ayer si hoy aún no registra). */
export function currentStreak(entries, today = new Date()) {
  const days = new Set(entries.map((e) => dayKey(e.createdAt)));
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Escapa un valor para CSV y evita "inyección de fórmulas" al abrirlo en Excel. */
export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCSV(entries) {
  const header = ['fecha', 'hora', 'animo', 'animo_texto', 'emocion', 'nota'];
  const rows = [...entries]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((e) => {
      const d = new Date(e.createdAt);
      return [
        dayKey(d),
        d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
        e.mood,
        MOOD_LABELS[e.mood],
        e.emotion,
        e.note,
      ]
        .map(csvCell)
        .join(',');
    });
  // El BOM (\uFEFF) hace que Excel muestre bien los acentos.
  const BOM = String.fromCharCode(0xfeff);
  return `${BOM}${[header.join(','), ...rows].join('\r\n')}`;
}
