import { describe, it, expect, beforeEach } from 'vitest';
import { STEPS, progressPercent, initGrounding } from '../../src/js/modules/grounding.js';

describe('grounding.js', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <section data-grounding>
        <div data-grounding-progress role="progressbar"><div data-grounding-bar></div></div>
        <div data-grounding-body></div>
        <button data-grounding-prev></button><button data-grounding-next></button>
      </section>`;
  });

  it('va de 5 a 1', () => {
    expect(STEPS.map((s) => s.cantidad)).toEqual([5, 4, 3, 2, 1]);
  });

  it('calcula el avance', () => {
    expect(progressPercent(0)).toBe(0);
    expect(progressPercent(5)).toBe(100);
  });

  it('el asistente avanza paso a paso y termina', () => {
    initGrounding();
    const body = () => document.querySelector('[data-grounding-body]');
    const next = document.querySelector('[data-grounding-next]');
    expect(body().querySelectorAll('input')).toHaveLength(5);
    next.click();
    expect(body().querySelectorAll('input')).toHaveLength(4);
    for (let i = 0; i < 4; i += 1) next.click();
    expect(body().textContent).toMatch(/momento presente/);
    expect(document.querySelector('[data-grounding-progress]').getAttribute('aria-valuenow')).toBe(
      '100',
    );
  });
});
