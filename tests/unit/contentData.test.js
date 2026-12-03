/**
 * Revisa el contenido JSON contra las reglas de contenido seguro (SPEC.md, sección 9).
 */
import { describe, it, expect } from 'vitest';
import contenido from '../../src/data/contenido.json';
import consejos from '../../src/data/consejos.json';
import mitos from '../../src/data/mitos.json';
import frases from '../../src/data/frases.json';

const GROUPS = ['all', 'teen', 'young', 'adult', 'senior'];
const allText = JSON.stringify([contenido, consejos, mitos, frases]).toLowerCase();

describe('contenido.json', () => {
  it('tiene los 8 temas de la especificación', () => {
    expect(contenido.temas.map((t) => t.slug).sort()).toEqual(
      [
        'ansiedad',
        'autoestima',
        'burnout',
        'ciberacoso',
        'depresion',
        'duelo',
        'estres',
        'sueno',
      ].sort(),
    );
  });

  it.each(contenido.temas.map((t) => [t.slug, t]))(
    '%s tiene todas sus secciones y fuente',
    (_, tema) => {
      expect(tema.body.que_es.length).toBeGreaterThan(40);
      expect(tema.body.senales.length).toBeGreaterThanOrEqual(3);
      expect(tema.body.que_hacer.length).toBeGreaterThanOrEqual(3);
      expect(tema.body.cuando_ayuda.length).toBeGreaterThan(40);
      expect(tema.fuente.url).toMatch(/^https:\/\//);
      tema.age_groups.forEach((g) => expect(GROUPS).toContain(g));
    },
  );
});

describe('reglas de contenido seguro', () => {
  it('no usa lenguaje estigmatizante', () => {
    for (const word of [' loco', ' loca', 'depresivo', 'exagerad', 'es solo estrés']) {
      expect(allText).not.toContain(word);
    }
  });

  it('cada mito y el dato de concientización llevan fuente', () => {
    mitos.mitos.forEach((m) => expect(m.fuente.url).toMatch(/^https:\/\//));
    expect(frases.dato.fuente.url).toMatch(/^https:\/\//);
  });

  it('el contenido para adolescentes no incluye temas solo para adultos', () => {
    const teen = contenido.temas.filter(
      (t) => t.age_groups.includes('teen') || t.age_groups.includes('all'),
    );
    expect(teen.map((t) => t.slug)).not.toContain('burnout');
  });

  it('los consejos usan grupos de edad válidos', () => {
    consejos.consejos.forEach((c) => c.age_groups.forEach((g) => expect(GROUPS).toContain(g)));
  });
});
