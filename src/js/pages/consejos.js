/** Página Consejos: tarjetas de hábitos, filtro por categoría y "Dame un consejo". */
import data from '../../data/consejos.json';
import { getCategories, filterTips, pickRandomTip } from '../modules/tips.js';
import { el } from '../utils/dom.js';
import { initReveal } from '../modules/reveal.js';
import { getAgeGroup, AGE_EVENT } from '../modules/ageGate.js';
import { renderGroupNotice } from '../utils/groupNotice.js';

const state = { categoria: 'todos', lastRandom: null, group: null, showAll: false };
const activeGroup = () => (state.showAll ? null : state.group);
const label = (cat) => (cat === 'todos' ? 'Todos' : cat[0].toUpperCase() + cat.slice(1));

function tipCard(tip, extraClass = '') {
  return el('article', { class: `card tip ${extraClass}`, id: tip.id }, [
    el('span', { class: 'card__icon', 'aria-hidden': 'true', text: tip.icono }),
    el('h3', { class: 'card__title', text: tip.titulo }),
    el('p', { class: 'card__text', text: tip.texto }),
    el('span', { class: 'tag', text: label(tip.categoria) }),
  ]);
}

function renderGrid(root) {
  const grid = root.querySelector('[data-tips]');
  const tips = filterTips(data.consejos, { categoria: state.categoria, group: activeGroup() });
  renderGroupNotice(root.querySelector('[data-group-notice]'), {
    group: state.group,
    showingAll: state.showAll,
    onToggle: () => {
      state.showAll = !state.showAll;
      renderGrid(root);
    },
  });
  grid.replaceChildren(...tips.map((t) => el('li', { class: 'reveal' }, [tipCard(t)])));
  initReveal(grid);
}

export function initTips(root = document) {
  const filters = root.querySelector('[data-tip-filters]');
  const randomButton = root.querySelector('[data-random-tip]');
  const randomOut = root.querySelector('[data-random-out]');
  if (!filters) return;

  const chips = getCategories(data.consejos).map((cat) =>
    el('button', {
      class: 'chip',
      type: 'button',
      'aria-pressed': String(cat === state.categoria),
      dataset: { categoria: cat },
      text: label(cat),
    }),
  );
  filters.replaceChildren(...chips);
  filters.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-categoria]');
    if (!chip) return;
    state.categoria = chip.dataset.categoria;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    renderGrid(root);
  });

  randomButton?.addEventListener('click', () => {
    const tip = pickRandomTip(
      filterTips(data.consejos, { group: activeGroup() }),
      state.lastRandom,
    );
    state.lastRandom = tip.id;
    const card = tipCard(tip, 'tip--random');
    card.removeAttribute('id');
    randomOut.replaceChildren(card);
  });

  state.group = getAgeGroup();
  renderGrid(root);
  document.addEventListener(AGE_EVENT, () => {
    state.group = getAgeGroup();
    state.showAll = false;
    renderGrid(root);
  });

  // Enlaces directos como consejos.html#familia: mostrar todo para que la tarjeta exista.
  if (location.hash) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!filterTips(data.consejos, { group: activeGroup() }).some((t) => t.id === id)) {
      state.showAll = true;
      renderGrid(root);
    }
    root.getElementById?.(id)?.scrollIntoView();
  }
}

initTips();
