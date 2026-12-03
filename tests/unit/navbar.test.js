import { describe, it, expect, beforeEach } from 'vitest';
import { initNavbar } from '../../src/js/modules/navbar.js';

describe('navbar.js', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <header data-navbar>
        <button data-nav-toggle aria-expanded="false"><span data-nav-toggle-label>Abrir menú</span></button>
        <nav data-nav-menu></nav>
      </header>`;
  });

  it('abre y cierra el menú actualizando aria-expanded', () => {
    initNavbar();
    const toggle = document.querySelector('[data-nav-toggle]');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('[data-navbar]').classList.contains('navbar--open')).toBe(true);
    expect(document.querySelector('[data-nav-toggle-label]').textContent).toBe('Cerrar menú');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('se cierra con Escape y regresa el foco al botón', () => {
    initNavbar();
    const toggle = document.querySelector('[data-nav-toggle]');
    toggle.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });
});
