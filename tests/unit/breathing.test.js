import { describe, it, expect } from 'vitest';
import { PATTERNS, cycleLength, phaseAt, formatTime } from '../../src/js/modules/breathing.js';

describe('breathing.js', () => {
  it('cada patrón dura lo correcto', () => {
    expect(cycleLength('caja')).toBe(16);
    expect(cycleLength('478')).toBe(19);
    expect(cycleLength('simple')).toBe(10);
  });

  it('4-7-8: inhala, sostén y exhala en los segundos correctos', () => {
    expect(phaseAt('478', 0).tipo).toBe('inhala');
    expect(phaseAt('478', 3.9).tipo).toBe('inhala');
    expect(phaseAt('478', 4).tipo).toBe('sosten');
    expect(phaseAt('478', 11).tipo).toBe('exhala');
    expect(phaseAt('478', 19).tipo).toBe('inhala'); // empieza un nuevo ciclo
  });

  it('cuenta los segundos que faltan de cada fase', () => {
    expect(phaseAt('caja', 0).restante).toBe(4);
    expect(phaseAt('caja', 2.5).restante).toBe(2);
  });

  it('formatea el temporizador', () => {
    expect(formatTime(180)).toBe('3:00');
    expect(formatTime(65.2)).toBe('1:06');
    expect(formatTime(-3)).toBe('0:00');
  });

  it('todos los patrones empiezan inhalando', () => {
    Object.keys(PATTERNS).forEach((id) => expect(phaseAt(id, 0).tipo).toBe('inhala'));
  });
});
