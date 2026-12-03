/**
 * Aviso "Mostrando contenido para 18 a 29 años · Ver todo" usado en Aprende y Consejos.
 */
import { el } from './dom.js';
import { GROUP_LABELS } from '../modules/ageGate.js';

export function renderGroupNotice(container, { group, showingAll, onToggle }) {
  if (!container) return;
  if (!group) {
    container.replaceChildren();
    container.hidden = true;
    return;
  }
  container.hidden = false;
  container.replaceChildren(
    el('span', {
      text: showingAll
        ? 'Mostrando contenido para todas las edades.'
        : `Mostrando contenido pensado para ${GROUP_LABELS[group].toLowerCase()}.`,
    }),
    el('button', {
      class: 'link-button',
      type: 'button',
      text: showingAll ? 'Ver solo lo de mi edad' : 'Ver todo',
      onclick: onToggle,
    }),
  );
}
