/** Lógica de Aprende: búsqueda, filtros y orden de los temas. */
import { normalize, isForGroup } from '../utils/text.js';

export const CATEGORIES = [
  { id: 'todos', label: 'Todos' },
  { id: 'emociones', label: 'Emociones' },
  { id: 'estres', label: 'Estrés y trabajo' },
  { id: 'perdidas', label: 'Pérdidas' },
  { id: 'habitos', label: 'Hábitos' },
  { id: 'relaciones', label: 'Relaciones e internet' },
];

/** Texto donde se busca: título, resumen y todo el detalle del tema. */
function searchableText(tema) {
  const { que_es, senales = [], que_hacer = [], cuando_ayuda } = tema.body ?? {};
  return normalize(
    [tema.titulo, tema.resumen, que_es, ...senales, ...que_hacer, cuando_ayuda].join(' '),
  );
}

export function filterTopics(temas, { query = '', categoria = 'todos', group = null } = {}) {
  const q = normalize(query);
  return temas
    .filter((t) => categoria === 'todos' || t.categoria === categoria)
    .filter((t) => isForGroup(t.age_groups, group))
    .filter((t) => !q || searchableText(t).includes(q))
    .sort((a, b) => a.sort_order - b.sort_order);
}

export function findTopic(temas, slug) {
  return temas.find((t) => t.slug === slug) ?? null;
}

/** Temas que hablan de crisis: su detalle siempre muestra las líneas de ayuda. */
export function mentionsCrisis(tema) {
  const text = normalize(tema.body?.cuando_ayuda);
  return /linea de la vida|911|hacerte dano/.test(text);
}
