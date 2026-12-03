/** Página Pide ayuda: líneas nacionales, recursos de Oaxaca con filtro por región y mapa. */
import recursosLocal from '../../data/recursos.json';
import { getResources } from '../services/api.js';
import {
  TYPE_LABELS,
  telHref,
  splitResources,
  filterByRegion,
  regionName,
  isPendingVerification,
} from '../modules/help.js';
import { el } from '../utils/dom.js';
import { initReveal } from '../modules/reveal.js';

const { regiones } = recursosLocal;
const state = { oaxaca: [], region: 'todas', map: null };

export function lineCard(r) {
  const href = telHref(r.phone);
  return el('li', { class: `card line-card${r.id === '911' ? ' line-card--urgent' : ''}` }, [
    el('h3', { class: 'card__title', text: r.name }),
    el('p', { class: 'card__text', text: r.hours ?? '' }),
    href
      ? el('a', {
          class: `btn ${r.id === '911' ? 'btn--danger' : 'btn--primary'} btn--block line-card__call`,
          href,
          'aria-label': `Llamar a ${r.name}: ${r.phone}`,
          text: `📞 ${r.phone}`,
        })
      : null,
  ]);
}

export function resourceCard(r) {
  const href = telHref(r.phone);
  return el('li', { class: 'card resource-card' }, [
    el('span', {
      class: 'tag',
      text: `${TYPE_LABELS[r.type] ?? 'Recurso'} · ${regionName(regiones, r.region)}`,
    }),
    el('h3', { class: 'card__title', text: r.name }),
    r.nota ? el('p', { class: 'card__text', text: r.nota }) : null,
    r.address ? el('p', { class: 'card__text', text: r.address }) : null,
    href
      ? el('a', { class: 'btn btn--primary', href, text: `📞 ${r.phone}` })
      : el('p', {
          class: 'card__text',
          text: 'Teléfono por confirmar. Mientras tanto, llama a la Línea de la Vida: 800 911 2000.',
        }),
    isPendingVerification(r)
      ? el('p', { class: 'pending', text: 'Datos pendientes de verificar con fuentes oficiales.' })
      : el('p', { class: 'hint', text: `Verificado: ${r.verified_at}` }),
  ]);
}

function renderOaxaca(root) {
  const list = root.querySelector('[data-oaxaca-list]');
  const status = root.querySelector('[data-oaxaca-status]');
  const items = filterByRegion(state.oaxaca, state.region);
  list.replaceChildren(...items.map(resourceCard));
  status.textContent = items.length
    ? `${items.length} ${items.length === 1 ? 'recurso' : 'recursos'} en ${state.region === 'todas' ? 'Oaxaca' : regionName(regiones, state.region)}.`
    : 'Aún no tenemos recursos registrados en esta región. Los centros de salud de SSO y la Línea de la Vida (800 911 2000) atienden en todo el estado.';
}

function selectRegion(root, id) {
  state.region = id;
  root
    .querySelectorAll('[data-region]')
    .forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.region === id)));
  renderOaxaca(root);
  state.map?.focusRegion(id);
}

export async function initHelpPage(root = document) {
  const linesList = root.querySelector('[data-lines]');
  const filters = root.querySelector('[data-region-filters]');
  if (!linesList || !filters) return;

  filters.replaceChildren(
    ...[{ id: 'todas', nombre: 'Todas' }, ...regiones].map((r) =>
      el('button', {
        class: 'chip',
        type: 'button',
        'aria-pressed': String(r.id === state.region),
        dataset: { region: r.id },
        text: r.nombre,
      }),
    ),
  );
  filters.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-region]');
    if (chip) selectRegion(root, chip.dataset.region);
  });

  // Primero se usan los datos locales (la página de ayuda nunca debe esperar a la red)
  // y después se actualizan con la API si responde. Así tampoco "brinca" el contenido.
  const render = (recursos, { lines = true } = {}) => {
    const { nacionales, oaxaca } = splitResources(recursos);
    if (lines) linesList.replaceChildren(...nacionales.map(lineCard));
    state.oaxaca = oaxaca;
    renderOaxaca(root);
  };
  // Las líneas nacionales ya vienen en el HTML; solo se dibuja la lista de Oaxaca.
  render(recursosLocal.recursos, { lines: false });
  initReveal(root);
  getResources().then(({ data, source }) => {
    if (source === 'api' && data.length) render(data);
  });

  // El mapa se carga al final; si falla (sin internet), la lista sigue funcionando.
  const mapBox = root.querySelector('[data-map]');
  try {
    const { initMap } = await import('../modules/map.js');
    state.map = await initMap(mapBox, {
      regiones,
      recursos: state.oaxaca,
      onSelectRegion: (id) => selectRegion(root, id),
    });
  } catch {
    mapBox.dataset.offline = 'true';
  }
}

initHelpPage();
