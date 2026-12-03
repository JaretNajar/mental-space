import { describe, it, expect, beforeEach } from 'vitest';
import {
  clampScale,
  changeScale,
  initFontSize,
  MIN_SCALE,
  MAX_SCALE,
} from '../../src/js/modules/fontSize.js';

describe('fontSize.js', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.style.removeProperty('--font-scale');
    document.body.innerHTML =
      '<button data-font-decrease></button><button data-font-increase></button>';
  });

  it('limita la escala entre el mínimo y el máximo', () => {
    expect(clampScale(5)).toBe(MAX_SCALE);
    expect(clampScale(0.1)).toBe(MIN_SCALE);
    expect(clampScale('abc')).toBe(1);
  });

  it('A+ y A− cambian la escala y la guardan', () => {
    initFontSize();
    expect(changeScale(1)).toBe(1.125);
    expect(localStorage.getItem('ms_fontScale')).toBe('1.125');
    expect(changeScale(-1)).toBe(1);
  });

  it('desactiva A+ al llegar al máximo', () => {
    initFontSize();
    for (let i = 0; i < 10; i += 1) changeScale(1);
    expect(document.querySelector('[data-font-increase]').disabled).toBe(true);
    expect(document.querySelector('[data-font-decrease]').disabled).toBe(false);
  });
});
