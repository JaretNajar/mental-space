/**
 * Bloque de líneas de ayuda. Regla 4 de SPEC.md: siempre que se mencione una crisis,
 * las líneas deben mostrarse en el mismo lugar.
 */
import { el } from './dom.js';

export const HELP_LINES = [
  { nombre: 'Emergencias', telefono: '911', tel: '911', urgente: true },
  { nombre: 'Línea de la Vida (24 h, gratuita)', telefono: '800 911 2000', tel: '8009112000' },
  { nombre: 'SAPTEL (24 h)', telefono: '55 5259 8121', tel: '5552598121' },
];

export function renderHelpLines(title = '¿Necesitas hablar con alguien ahora?') {
  return el('aside', { class: 'help-box', 'aria-label': 'Líneas de ayuda' }, [
    el('p', { class: 'help-box__title', text: title }),
    el(
      'ul',
      { class: 'help-box__list' },
      HELP_LINES.map((line) =>
        el('li', {}, [
          `${line.nombre}: `,
          el('a', { href: `tel:${line.tel}`, text: line.telefono }),
        ]),
      ),
    ),
  ]);
}
