/** Página Mitos y realidades: tarjetas que giran y preguntas frecuentes en acordeón. */
import data from '../../data/mitos.json';
import { el, sourceLink } from '../utils/dom.js';
import { renderHelpLines } from '../utils/helpLines.js';
import { initReveal } from '../modules/reveal.js';

export function mythCard(mito) {
  const button = el('button', { class: 'flip', type: 'button', 'aria-pressed': 'false' }, [
    el('span', { class: 'flip__inner' }, [
      el('span', { class: 'flip__face flip__front' }, [
        el('span', { class: 'flip__tag', text: 'Mito' }),
        el('span', { class: 'flip__text', text: mito.mito }),
        el('span', { class: 'flip__hint', text: 'Toca para ver la realidad' }),
      ]),
      el('span', { class: 'flip__face flip__back' }, [
        el('span', { class: 'flip__tag flip__tag--real', text: 'Realidad' }),
        el('span', { class: 'flip__text', text: mito.realidad }),
      ]),
    ]),
  ]);
  button.addEventListener('click', () => {
    const flipped = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', String(!flipped));
  });
  return el('li', { class: 'myth reveal' }, [
    button,
    sourceLink(mito.fuente),
    mito.crisis ? renderHelpLines() : null,
  ]);
}

export function faqItem(item) {
  return el('details', { class: 'faq__item' }, [
    el('summary', { text: item.pregunta }),
    el('div', { class: 'faq__answer' }, [
      el('p', { text: item.respuesta }),
      item.crisis ? renderHelpLines('Líneas de ayuda:') : null,
    ]),
  ]);
}

export function initMyths(root = document) {
  const grid = root.querySelector('[data-myths]');
  const faq = root.querySelector('[data-faq]');
  if (!grid || !faq) return;
  grid.replaceChildren(...data.mitos.map(mythCard));
  faq.replaceChildren(...data.faq.map(faqItem));
  initReveal(root);
}

initMyths();
