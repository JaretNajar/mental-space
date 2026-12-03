import { describe, it, expect } from 'vitest';
import data from '../../src/data/contenido.json';
import { filterTopics, findTopic, mentionsCrisis } from '../../src/js/modules/learn.js';
import { renderTopicDetail } from '../../src/js/pages/aprende.js';
import { normalize } from '../../src/js/utils/text.js';

describe('learn.js', () => {
  it('quita acentos para buscar', () => {
    expect(normalize('  Depresión ')).toBe('depresion');
  });

  it('busca sin importar acentos ni mayúsculas', () => {
    expect(filterTopics(data.temas, { query: 'DEPRESION' }).map((t) => t.slug)).toContain(
      'depresion',
    );
  });

  it('busca también dentro del detalle', () => {
    expect(filterTopics(data.temas, { query: 'capturas de pantalla' }).map((t) => t.slug)).toEqual([
      'ciberacoso',
    ]);
  });

  it('filtra por categoría y ordena por sort_order', () => {
    const result = filterTopics(data.temas, { categoria: 'estres' });
    expect(result.map((t) => t.slug)).toEqual(['estres', 'burnout']);
  });

  it('prepara el filtro por grupo de edad (Fase 3)', () => {
    const teen = filterTopics(data.temas, { group: 'teen' }).map((t) => t.slug);
    expect(teen).toContain('ciberacoso');
    expect(teen).not.toContain('burnout');
  });

  it('el detalle tiene las 4 secciones y fuente', () => {
    const detail = renderTopicDetail(findTopic(data.temas, 'ansiedad'));
    const text = detail.map((n) => n.textContent).join(' ');
    for (const s of [
      'Qué es',
      'Señales comunes',
      'Qué puedes hacer hoy',
      'Cuándo buscar ayuda profesional',
      'Fuente',
    ]) {
      expect(text).toContain(s);
    }
  });

  it('si el tema menciona una crisis, muestra las líneas de ayuda (regla 4)', () => {
    const tema = findTopic(data.temas, 'depresion');
    expect(mentionsCrisis(tema)).toBe(true);
    const detail = renderTopicDetail(tema);
    expect(detail.some((n) => n.querySelector?.('a[href="tel:911"]'))).toBe(true);
  });
});
