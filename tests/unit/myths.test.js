import { describe, it, expect } from 'vitest';
import data from '../../src/data/mitos.json';
import { mythCard, faqItem } from '../../src/js/pages/mitos.js';

describe('mitos.js', () => {
  it('la tarjeta gira al hacer clic y lo anuncia con aria-pressed', () => {
    const card = mythCard(data.mitos[0]);
    const button = card.querySelector('.flip');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(card.textContent).toContain(data.mitos[0].realidad);
  });

  it('los mitos que hablan de crisis muestran las líneas de ayuda', () => {
    data.mitos
      .filter((m) => m.crisis)
      .forEach((m) => expect(mythCard(m).querySelector('a[href="tel:8009112000"]')).not.toBeNull());
  });

  it('las preguntas frecuentes usan <details> accesible', () => {
    const item = faqItem(data.faq[0]);
    expect(item.tagName).toBe('DETAILS');
    expect(item.querySelector('summary').textContent).toBe(data.faq[0].pregunta);
  });
});
