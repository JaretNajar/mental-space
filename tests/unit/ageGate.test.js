import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  groupFromAge,
  getAgeGroup,
  getStoredGroup,
  setAgeGroup,
  initAgeGate,
  AGE_EVENT,
} from '../../src/js/modules/ageGate.js';

const partials = resolve(import.meta.dirname, '../../src/partials');
const ageHtml = readFileSync(resolve(partials, 'age.html'), 'utf8');

function mount() {
  document.body.innerHTML = `
    <button data-age-change>Cambiar edad <span data-age-current></span></button>
    <p data-teen-banner hidden>Habla con un adulto de confianza</p>
    ${ageHtml}`;
  return initAgeGate();
}

const dialog = () => document.querySelector('[data-age-dialog]');
const step = (name) => document.querySelector(`[data-age-step="${name}"]`);

function submitAge(value) {
  document.querySelector('[data-age-input]').value = value;
  document
    .querySelector('[data-age-form]')
    .dispatchEvent(new Event('submit', { cancelable: true }));
}

describe('groupFromAge', () => {
  it.each([
    [11, 'child'],
    [12, 'teen'],
    [17, 'teen'],
    [18, 'young'],
    [29, 'young'],
    [30, 'adult'],
    [59, 'adult'],
    [60, 'senior'],
    [95, 'senior'],
  ])('%i años → %s', (age, group) => expect(groupFromAge(age)).toBe(group));

  it.each(['', 'abc', '-5', '0', '200', '12.5', null])('rechaza "%s"', (value) =>
    expect(groupFromAge(value)).toBeNull(),
  );
});

describe('getAgeGroup / setAgeGroup', () => {
  beforeEach(() => localStorage.clear());

  it('guarda solo el grupo, nunca la edad', () => {
    setAgeGroup(groupFromAge(34));
    expect(localStorage.getItem('ms_ageGroup')).toBe('adult');
    expect(JSON.stringify(localStorage)).not.toContain('34');
    expect(getAgeGroup()).toBe('adult');
    expect(document.documentElement.dataset.ageGroup).toBe('adult');
    expect(document.body.dataset.ageGroup).toBe('adult');
  });

  it('"Prefiero no decirlo" y menores de 12 ven contenido general', () => {
    setAgeGroup('none');
    expect(getAgeGroup()).toBeNull();
    setAgeGroup('child');
    expect(getAgeGroup()).toBeNull();
  });

  it('rechaza grupos inventados', () => {
    expect(() => setAgeGroup('admin')).toThrow();
    localStorage.setItem('ms_ageGroup', '<script>');
    expect(getStoredGroup()).toBeNull();
  });

  it('avisa a la página cuando cambia el grupo', () => {
    let received = null;
    document.addEventListener(AGE_EVENT, (e) => (received = e.detail.group), { once: true });
    setAgeGroup('teen');
    expect(received).toBe('teen');
  });
});

describe('modal de bienvenida', () => {
  beforeEach(() => localStorage.clear());

  it('aparece en la primera visita', () => {
    mount();
    expect(dialog().open).toBe(true);
    expect(step('ask').hidden).toBe(false);
  });

  it('no aparece si ya respondió', () => {
    localStorage.setItem('ms_ageGroup', 'young');
    mount();
    expect(dialog().open).toBe(false);
  });

  it('con 15 años: guarda "teen", cierra y muestra el aviso de adulto de confianza', () => {
    mount();
    submitAge('15');
    expect(getAgeGroup()).toBe('teen');
    expect(dialog().open).toBe(false);
    expect(document.querySelector('[data-teen-banner]').hidden).toBe(false);
  });

  it('con una edad no válida muestra un error y no guarda nada', () => {
    mount();
    submitAge('abc');
    expect(document.querySelector('[data-age-error]').textContent).toMatch(/entre 1 y 120/);
    expect(document.querySelector('[data-age-input]').getAttribute('aria-invalid')).toBe('true');
    expect(getStoredGroup()).toBeNull();
  });

  it('con 9 años muestra la pantalla amable con líneas de ayuda', () => {
    mount();
    submitAge('9');
    expect(step('child').hidden).toBe(false);
    expect(step('child').textContent).toMatch(/mayores de 12/);
    expect(step('child').querySelector('a[href="tel:911"]')).not.toBeNull();
  });

  it('"Prefiero no decirlo" cierra el modal con contenido general', () => {
    mount();
    document.querySelector('[data-age-skip]').click();
    expect(getStoredGroup()).toBe('none');
    expect(dialog().open).toBe(false);
  });

  it('el botón "Cambiar edad" vuelve a abrir el modal', () => {
    localStorage.setItem('ms_ageGroup', 'adult');
    mount();
    document.querySelector('[data-age-change]').click();
    expect(dialog().open).toBe(true);
    expect(document.querySelector('[data-age-current]').textContent).toBe('30 a 59 años');
  });
});
