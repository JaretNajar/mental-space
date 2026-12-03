import { describe, it, expect, beforeEach } from 'vitest';
import {
  THEMES,
  isValidTheme,
  resolveInitialTheme,
  applyTheme,
  setTheme,
  initTheme,
} from '../../src/js/modules/theme.js';

describe('theme.js', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.body.innerHTML = `
      <select data-theme-select>
        <option value="light"></option><option value="dark"></option><option value="contrast"></option>
      </select>`;
  });

  it('acepta solo los tres temas válidos', () => {
    expect(THEMES).toEqual(['light', 'dark', 'contrast']);
    expect(isValidTheme('dark')).toBe(true);
    expect(isValidTheme('rosa')).toBe(false);
  });

  it('usa el tema guardado o el del sistema', () => {
    expect(resolveInitialTheme('contrast', false)).toBe('contrast');
    expect(resolveInitialTheme(null, true)).toBe('dark');
    expect(resolveInitialTheme('invalido', false)).toBe('light');
  });

  it('aplica el tema en <html> y cae a claro si es inválido', () => {
    expect(applyTheme('dark')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(applyTheme('<script>')).toBe('light');
  });

  it('guarda la elección en localStorage', () => {
    setTheme('contrast');
    expect(localStorage.getItem('ms_theme')).toBe('contrast');
  });

  it('el selector cambia el tema', () => {
    initTheme();
    const select = document.querySelector('[data-theme-select]');
    select.value = 'dark';
    select.dispatchEvent(new Event('change'));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('ms_theme')).toBe('dark');
  });
});
