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

describe('orden por grupo de edad', () => {
  it('cada grupo ve primero sus temas destacados', () => {
    expect(filterTopics(data.temas, { group: 'teen' })[0].slug).toBe('ciberacoso');
    expect(filterTopics(data.temas, { group: 'adult' })[0].slug).toBe('burnout');
    expect(filterTopics(data.temas, { group: 'senior' })[0].slug).toBe('duelo');
    expect(filterTopics(data.temas, {})[0].slug).toBe('ansiedad');
  });

  it('ningún tema desaparece del orden para un grupo que sí puede verlo', () => {
    for (const group of ['teen', 'young', 'adult', 'senior']) {
      const visibles = data.temas.filter(
        (t) => t.age_groups.includes('all') || t.age_groups.includes(group),
      );
      expect(filterTopics(data.temas, { group })).toHaveLength(visibles.length);
    }
  });
});
