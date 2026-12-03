import { describe, it, expect, beforeEach } from 'vitest';
import { initCrisisButton, isHelpShortcut } from '../../src/js/modules/crisisButton.js';

describe('crisisButton.js', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <button data-crisis-open>Necesito ayuda ahora</button>
      <dialog data-crisis-dialog><a href="tel:911">911</a></dialog>`;
  });

  const dialog = () => document.querySelector('[data-crisis-dialog]');

  it('abre el modal al hacer clic en el botón', () => {
    initCrisisButton();
    document.querySelector('[data-crisis-open]').click();
    expect(dialog().open).toBe(true);
  });

  it('abre el modal con Alt + H', () => {
    initCrisisButton();
    document.dispatchEvent(new KeyboardEvent('keydown', { altKey: true, code: 'KeyH', key: 'h' }));
    expect(dialog().open).toBe(true);
  });

  it('reconoce el atajo solo con Alt + H', () => {
    expect(isHelpShortcut({ altKey: true, code: 'KeyH' })).toBe(true);
    expect(isHelpShortcut({ altKey: false, code: 'KeyH' })).toBe(false);
    expect(isHelpShortcut({ altKey: true, ctrlKey: true, code: 'KeyH' })).toBe(false);
  });

  it('el modal incluye el 911', () => {
    expect(dialog().querySelector('a[href="tel:911"]')).not.toBeNull();
  });
});
