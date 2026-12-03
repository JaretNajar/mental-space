/** Página de Inicio: saludo según la hora, frase del día, check-in y dato de concientización. */
import frasesData from '../../data/frases.json';
import { getQuote } from '../services/api.js';
import { skeletonLines } from '../utils/skeleton.js';
import contenido from '../../data/contenido.json';
import { greetingFor, quoteOfDay, MOODS, suggestionFor, FOR_YOU } from '../modules/home.js';
import { getAgeGroup, AGE_EVENT } from '../modules/ageGate.js';
import { findTopic } from '../modules/learn.js';
import { el, sourceLink } from '../utils/dom.js';
import { renderHelpLines } from '../utils/helpLines.js';
import { initReveal } from '../modules/reveal.js';

export function renderGreeting(root = document, date = new Date(), group = getAgeGroup()) {
  const target = root.querySelector('[data-greeting]');
  if (target) target.textContent = greetingFor(date.getHours(), group);
}

/** Sección "Pensado para ti": cambia según el grupo de edad; oculta si no hay grupo. */
export function renderForYou(root = document, group = getAgeGroup()) {
  const section = root.querySelector('[data-for-you]');
  if (!section) return;
  const config = FOR_YOU[group];
  section.hidden = !config;
  if (!config) return;

  section.querySelector('[data-for-you-title]').textContent = config.titulo;
  const cards = config.temas
    .map((slug) => findTopic(contenido.temas, slug))
    .filter(Boolean)
    .map((tema) =>
      el('li', {}, [
        el('a', { class: 'card', href: `/pages/aprende.html#${tema.slug}` }, [
          el('span', { class: 'card__icon', 'aria-hidden': 'true', text: tema.icono }),
          el('span', { class: 'card__title', text: tema.titulo }),
          el('span', { class: 'card__text', text: tema.resumen }),
        ]),
      ]),
    );
  section.querySelector('[data-for-you-topics]').replaceChildren(...cards);
  section
    .querySelector('[data-for-you-extra]')
    .replaceChildren(
      el('p', { class: 'lead', text: config.extra.texto }),
      el('a', { href: config.extra.href, text: config.extra.enlace }),
    );
}

export function renderQuote(
  root = document,
  date = new Date(),
  frase = quoteOfDay(frasesData.frases, date),
) {
  const target = root.querySelector('[data-quote]');
  if (!target || !frase) return;
  target.replaceChildren(
    el('blockquote', { class: 'quote__text' }, [el('p', { text: `“${frase.texto}”` })]),
    el('p', { class: 'quote__author', text: `— ${frase.autor}` }),
  );
}

export function renderCheckin(root = document) {
  const options = root.querySelector('[data-checkin-options]');
  const result = root.querySelector('[data-checkin-result]');
  if (!options || !result) return;

  const buttons = MOODS.map((mood) =>
    el(
      'button',
      { class: 'mood', type: 'button', 'aria-pressed': 'false', dataset: { mood: mood.id } },
      [
        el('span', { class: 'mood__emoji', 'aria-hidden': 'true', text: mood.emoji }),
        el('span', { class: 'mood__label', text: mood.label }),
      ],
    ),
  );
  options.replaceChildren(...buttons);

  options.addEventListener('click', (event) => {
    const button = event.target.closest('[data-mood]');
    if (!button) return;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    const mood = suggestionFor(button.dataset.mood);
    result.replaceChildren(
      el('p', { text: mood.mensaje }),
      el('a', { class: 'btn btn--primary', href: mood.enlace.href, text: mood.enlace.texto }),
      mood.mostrarLineas
        ? renderHelpLines('Si lo necesitas, aquí hay alguien para escucharte:')
        : null,
    );
    result.hidden = false;
  });
}

/** Frase del día desde la API (con respaldo local) y esqueleto mientras carga. */
export async function loadQuote(root = document) {
  const target = root.querySelector('[data-quote]');
  if (!target) return;
  target.replaceChildren(...skeletonLines(2));
  const { data } = await getQuote();
  renderQuote(root, new Date(), data);
}

export function renderFact(root = document) {
  const target = root.querySelector('[data-fact]');
  if (!target) return;
  const { texto, fuente } = frasesData.dato;
  target.replaceChildren(el('p', { class: 'lead', text: texto }), sourceLink(fuente));
}

renderGreeting();
renderForYou();
loadQuote();
renderCheckin();
renderFact();
initReveal();

// Si el usuario cambia su edad, el saludo y "Pensado para ti" se actualizan sin recargar.
document.addEventListener(AGE_EVENT, () => {
  renderGreeting();
  renderForYou();
});
