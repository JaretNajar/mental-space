/** Esqueletos de carga (skeleton loaders) mientras responde la API. */
import { el } from './dom.js';

export function skeletonLines(count = 3) {
  return Array.from({ length: count }, (_, i) =>
    el('span', {
      class: `skeleton skeleton--line${i === count - 1 ? ' skeleton--short' : ''}`,
      'aria-hidden': 'true',
    }),
  );
}

export function skeletonCards(count = 4) {
  return Array.from({ length: count }, () =>
    el('li', { 'aria-hidden': 'true' }, [
      el('div', { class: 'card card--skeleton' }, [
        el('span', { class: 'skeleton skeleton--icon' }),
        ...skeletonLines(3),
      ]),
    ]),
  );
}
