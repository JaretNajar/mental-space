/**
 * Verifica que cada combinación de texto y fondo de los tres temas tenga
 * contraste ≥ 4.5:1 (WCAG 2.1 AA), leyendo los colores directamente del CSS.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const themesDir = resolve(import.meta.dirname, '../../src/css/themes');

function readVars(file) {
  const css = readFileSync(resolve(themesDir, file), 'utf8');
  return Object.fromEntries(
    [...css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
  );
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const PAIRS = [
  ['color-text', 'color-bg'],
  ['color-text', 'color-surface'],
  ['color-text', 'color-surface-alt'],
  ['color-text-muted', 'color-bg'],
  ['color-text-muted', 'color-surface'],
  ['color-text-muted', 'color-surface-alt'],
  ['color-link', 'color-bg'],
  ['color-link', 'color-surface'],
  ['color-link', 'color-surface-alt'],
  ['color-on-primary', 'color-primary-strong'],
  ['color-on-danger', 'color-danger-strong'],
  ['color-danger-strong', 'color-surface'],
];

describe.each(['light.css', 'dark.css', 'contrast.css'])('contraste en %s', (file) => {
  const vars = readVars(file);
  it.each(PAIRS)('%s sobre %s ≥ 4.5:1', (fg, bg) => {
    expect(vars[fg], `falta --${fg}`).toBeDefined();
    expect(vars[bg], `falta --${bg}`).toBeDefined();
    expect(contrast(vars[fg], vars[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('contraste del tema claro para adolescentes', () => {
  const light = readVars('light.css');
  const css = readFileSync(resolve(themesDir, 'age-groups.css'), 'utf8');
  const teenAlt = css.match(/--color-surface-alt:\s*(#[0-9a-f]{6})/i)[1];
  it.each(['color-text', 'color-text-muted', 'color-link', 'color-danger-strong'])(
    '%s sobre el fondo alterno ≥ 4.5:1',
    (fg) => expect(contrast(light[fg], teenAlt)).toBeGreaterThanOrEqual(4.5),
  );
});
