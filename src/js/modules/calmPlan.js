/** Plan de calma personal: se guarda solo en este dispositivo y se puede descargar o imprimir. */
import { HELP_LINES } from '../utils/helpLines.js';

export const PLAN_FIELDS = [
  {
    id: 'calma',
    titulo: 'Lo que me ayuda a calmarme',
    ayuda: 'Por ejemplo: escuchar música, caminar, bañarme, dibujar.',
  },
  {
    id: 'personas',
    titulo: 'Personas a las que puedo llamar',
    ayuda: 'Nombre y teléfono de 2 o 3 personas de confianza.',
  },
  {
    id: 'lugares',
    titulo: 'Lugares que me dan paz',
    ayuda: 'Por ejemplo: el parque, la casa de mi abuela, mi cuarto.',
  },
  {
    id: 'recordatorio',
    titulo: 'Algo que quiero recordarme',
    ayuda: 'Una frase o una razón que te dé ánimo.',
  },
];
export const FIELD_MAX = 600;

export function sanitizePlan(raw) {
  const plan = {};
  for (const { id } of PLAN_FIELDS) {
    const value = raw && typeof raw[id] === 'string' ? raw[id] : '';
    plan[id] = value.slice(0, FIELD_MAX);
  }
  return plan;
}

export function isEmptyPlan(plan) {
  return PLAN_FIELDS.every(({ id }) => !plan[id]?.trim());
}

/** Texto plano del plan para descargarlo (incluye siempre las líneas de ayuda). */
export function planToText(plan, date = new Date()) {
  const lines = [
    'MI PLAN DE CALMA · Mental Space',
    `Actualizado: ${date.toLocaleDateString('es-MX')}`,
    '',
  ];
  for (const { id, titulo } of PLAN_FIELDS) {
    lines.push(titulo.toUpperCase(), plan[id]?.trim() || '(sin llenar)', '');
  }
  lines.push('SI NECESITO AYUDA AHORA');
  HELP_LINES.forEach((l) => lines.push(`${l.nombre}: ${l.telefono}`));
  return lines.join('\r\n');
}
