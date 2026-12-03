/** Página de Inicio: saludo según la hora, frase del día, check-in y dato de concientización. */
import frasesData from '../../data/frases.json';
import { getGreeting, quoteOfDay, MOODS, suggestionFor } from '../modules/home.js';
import { el, sourceLink } from '../utils/dom.js';
import { renderHelpLines } from '../utils/helpLines.js';
import { initReveal } from '../modules/reveal.js';

export function renderGreeting(root = document, date = new Date()) {
  const target = root.querySelector('[data-greeting]');
  if (target) target.textContent = `${getGreeting(date.getHours())}, qué bueno que estás aquí.`;
}

export function renderQuote(root = document, date = new Date()) {
  const target = root.querySelector('[data-quote]');
  const frase = quoteOfDay(frasesData.frases, date);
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

export function renderFact(root = document) {
  const target = root.querySelector('[data-fact]');
  if (!target) return;
  const { texto, fuente } = frasesData.dato;
  target.replaceChildren(el('p', { class: 'lead', text: texto }), sourceLink(fuente));
}

renderGreeting();
renderQuote();
renderCheckin();
renderFact();
initReveal();
