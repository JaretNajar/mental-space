import { describe, it, expect, beforeEach } from 'vitest';
import { getGreeting, quoteOfDay, suggestionFor, MOODS } from '../../src/js/modules/home.js';
import { renderCheckin, renderQuote } from '../../src/js/pages/inicio.js';

describe('home.js', () => {
  it('saluda según la hora', () => {
    expect(getGreeting(7)).toBe('Buenos días');
    expect(getGreeting(15)).toBe('Buenas tardes');
    expect(getGreeting(22)).toBe('Buenas noches');
    expect(getGreeting(2)).toBe('Buenas noches');
  });

  it('la frase del día es la misma todo el día y cambia al siguiente', () => {
    const quotes = ['a', 'b', 'c'];
    const morning = quoteOfDay(quotes, new Date(2026, 11, 3, 8));
    expect(quoteOfDay(quotes, new Date(2026, 11, 3, 23))).toBe(morning);
    expect(quoteOfDay(quotes, new Date(2026, 11, 4, 8))).not.toBe(morning);
  });

  it('tiene 5 estados de ánimo y "ansioso" sugiere respiración', () => {
    expect(MOODS).toHaveLength(5);
    expect(suggestionFor('ansioso').mensaje).toMatch(/respira/i);
    expect(suggestionFor('nada')).toBeNull();
  });
});

describe('página de Inicio', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div data-quote></div>
      <div data-checkin-options></div>
      <div data-checkin-result hidden></div>`;
  });

  it('muestra la frase del día', () => {
    renderQuote(document, new Date(2026, 11, 3));
    expect(document.querySelector('[data-quote]').textContent.length).toBeGreaterThan(10);
  });

  it('al elegir "Triste" muestra una sugerencia y las líneas de ayuda', () => {
    renderCheckin();
    document.querySelector('[data-mood="triste"]').click();
    const result = document.querySelector('[data-checkin-result]');
    expect(result.hidden).toBe(false);
    expect(result.querySelector('a[href="tel:8009112000"]')).not.toBeNull();
    expect(document.querySelector('[data-mood="triste"]').getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});
