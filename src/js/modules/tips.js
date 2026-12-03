/** Lógica de Consejos: filtros y consejo al azar. */
import { isForGroup } from '../utils/text.js';

export function getCategories(consejos) {
  return ['todos', ...new Set(consejos.map((c) => c.categoria))];
}

export function filterTips(consejos, { categoria = 'todos', group = null } = {}) {
  return consejos
    .filter((c) => categoria === 'todos' || c.categoria === categoria)
    .filter((c) => isForGroup(c.age_groups, group));
}

/** Elige un consejo al azar, distinto del anterior si hay más de uno. */
export function pickRandomTip(consejos, previousId = null, random = Math.random) {
  if (!consejos.length) return null;
  const pool = consejos.length > 1 ? consejos.filter((c) => c.id !== previousId) : consejos;
  return pool[Math.floor(random() * pool.length)];
}
