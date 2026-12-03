/** Página Aprende: tarjetas por tema, buscador, filtros y detalle en un modal. */
import { CATEGORIES, filterTopics, findTopic, mentionsCrisis } from '../modules/learn.js';
import { openDialog } from '../modules/crisisButton.js';
import { el, sourceLink } from '../utils/dom.js';
import { renderHelpLines } from '../utils/helpLines.js';
import { initReveal } from '../modules/reveal.js';
import { getAgeGroup, AGE_EVENT } from '../modules/ageGate.js';
import { renderGroupNotice } from '../utils/groupNotice.js';
import { getContent } from '../services/api.js';
import contenidoLocal from '../../data/contenido.json';

const state = { temas: [], query: '', categoria: 'todos', group: null, showAll: false };

function topicCard(tema) {
  return el('li', { class: 'reveal' }, [
    el('a', { class: 'card card--topic', href: `#${tema.slug}`, dataset: { topic: tema.slug } }, [
      el('span', { class: 'card__icon', 'aria-hidden': 'true', text: tema.icono }),
      el('span', { class: 'card__title', text: tema.titulo }),
      el('span', { class: 'card__text', text: tema.resumen }),
      el('span', { class: 'card__more', text: 'Leer más' }),
    ]),
  ]);
}

function detailSection(title, content) {
  return el('section', { class: 'topic__section' }, [el('h3', { text: title }), content]);
}

export function renderTopicDetail(tema) {
  const { que_es, senales, que_hacer, cuando_ayuda } = tema.body;
  const list = (items) =>
    el(
      'ul',
      { class: 'topic__list' },
      items.map((t) => el('li', { text: t })),
    );
  return [
    el('h2', { class: 'modal__title', id: 'topic-title' }, [
      el('span', { 'aria-hidden': 'true', text: `${tema.icono} ` }),
      tema.titulo,
    ]),
    detailSection('Qué es', el('p', { text: que_es })),
    detailSection('Señales comunes', list(senales)),
    detailSection('Qué puedes hacer hoy', list(que_hacer)),
    detailSection('Cuándo buscar ayuda profesional', el('p', { text: cuando_ayuda })),
    mentionsCrisis(tema) ? renderHelpLines() : null,
    sourceLink(tema.fuente),
  ].filter(Boolean);
}

function renderGrid(root) {
  const grid = root.querySelector('[data-topics]');
  const status = root.querySelector('[data-topics-status]');
  const group = state.showAll ? null : state.group;
  const temas = filterTopics(state.temas, { ...state, group });
  renderGroupNotice(root.querySelector('[data-group-notice]'), {
    group: state.group,
    showingAll: state.showAll,
    onToggle: () => {
      state.showAll = !state.showAll;
      renderGrid(root);
    },
  });
  grid.replaceChildren(...temas.map(topicCard));
  status.textContent = temas.length
    ? `${temas.length} ${temas.length === 1 ? 'tema encontrado' : 'temas encontrados'}`
    : 'No encontramos temas con esa búsqueda. Prueba con otra palabra.';
  initReveal(grid);
}

function renderFilters(root) {
  const container = root.querySelector('[data-filters]');
  const chips = CATEGORIES.map((c) =>
    el('button', {
      class: 'chip',
      type: 'button',
      'aria-pressed': String(c.id === state.categoria),
      dataset: { categoria: c.id },
      text: c.label,
    }),
  );
  container.replaceChildren(...chips);
  container.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-categoria]');
    if (!chip) return;
    state.categoria = chip.dataset.categoria;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    renderGrid(root);
  });
}

function openTopic(root, slug) {
  const tema = findTopic(state.temas, slug);
  const dialog = root.querySelector('[data-topic-dialog]');
  if (!tema || !dialog) return;
  dialog.querySelector('[data-topic-body]').replaceChildren(...renderTopicDetail(tema));
  openDialog(dialog);
}

export function initLearn(root = document) {
  const search = root.querySelector('[data-search]');
  const dialog = root.querySelector('[data-topic-dialog]');
  if (!search || !dialog) return;

  state.group = getAgeGroup();
  renderFilters(root);

  // Se dibuja de inmediato con el contenido local y luego se actualiza con la API,
  // así la página no espera a la red ni "brinca" cuando llegan los datos.
  state.temas = contenidoLocal.temas;
  renderGrid(root);
  getContent().then(({ data, source }) => {
    if (source !== 'api' || !data.length) return;
    state.temas = data;
    renderGrid(root);
    if (location.hash && !dialog.open) openTopic(root, decodeURIComponent(location.hash.slice(1)));
  });

  document.addEventListener(AGE_EVENT, () => {
    state.group = getAgeGroup();
    state.showAll = false;
    renderGrid(root);
  });

  search.addEventListener('input', () => {
    state.query = search.value;
    renderGrid(root);
  });

  // Abrir el detalle con el enlace #tema (también permite compartir el enlace directo).
  const fromHash = () => openTopic(root, decodeURIComponent(location.hash.slice(1)));
  window.addEventListener('hashchange', fromHash);
  if (location.hash) fromHash();

  dialog.addEventListener('close', () => {
    const slug = location.hash.slice(1);
    history.replaceState(null, '', location.pathname);
    root.querySelector(`[data-topic="${CSS.escape(slug)}"]`)?.focus();
  });
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
}

initLearn();
