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

/** Orden de los temas según el grupo de edad: primero lo más relevante para cada etapa. */
export const GROUP_PRIORITY = {
  teen: ['ciberacoso', 'autoestima', 'ansiedad', 'estres', 'sueno', 'depresion', 'duelo'],
  young: [
    'ansiedad',
    'estres',
    'depresion',
    'autoestima',
    'sueno',
    'ciberacoso',
    'burnout',
    'duelo',
  ],
  adult: ['burnout', 'estres', 'sueno', 'duelo', 'ansiedad', 'depresion', 'autoestima'],
  senior: ['duelo', 'sueno', 'depresion', 'ansiedad', 'autoestima', 'estres'],
};

function rank(tema, group) {
  const order = GROUP_PRIORITY[group];
  const index = order ? order.indexOf(tema.slug) : -1;
  return index === -1 ? 100 + tema.sort_order : index;
}

export function filterTopics(temas, { query = '', categoria = 'todos', group = null } = {}) {
  const q = normalize(query);
  return temas
    .filter((t) => categoria === 'todos' || t.categoria === categoria)
    .filter((t) => isForGroup(t.age_groups, group))
    .filter((t) => !q || searchableText(t).includes(q))
    .sort((a, b) => rank(a, group) - rank(b, group));
}

export function findTopic(temas, slug) {
  return temas.find((t) => t.slug === slug) ?? null;
}

/** Temas que hablan de crisis: su detalle siempre muestra las líneas de ayuda. */
export function mentionsCrisis(tema) {
  const text = normalize(tema.body?.cuando_ayuda);
  return /linea de la vida|911|hacerte dano/.test(text);
}
