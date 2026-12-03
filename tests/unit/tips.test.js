import { describe, it, expect } from 'vitest';
import data from '../../src/data/consejos.json';
import { getCategories, filterTips, pickRandomTip } from '../../src/js/modules/tips.js';

describe('tips.js', () => {
  it('incluye "todos" y las categorías sin repetir', () => {
    const cats = getCategories(data.consejos);
    expect(cats[0]).toBe('todos');
    expect(new Set(cats).size).toBe(cats.length);
  });

  it('filtra por categoría', () => {
    expect(
      filterTips(data.consejos, { categoria: 'pausas' }).every((c) => c.categoria === 'pausas'),
    ).toBe(true);
  });

  it('filtra por grupo de edad', () => {
    const senior = filterTips(data.consejos, { group: 'senior' }).map((c) => c.id);
    expect(senior).toContain('familia');
    expect(senior).not.toContain('examen');
  });

  it('el consejo al azar no repite el anterior', () => {
    const tips = [{ id: 'a' }, { id: 'b' }];
    for (let i = 0; i < 10; i += 1) expect(pickRandomTip(tips, 'a').id).toBe('b');
    expect(pickRandomTip([], null)).toBeNull();
  });
});
