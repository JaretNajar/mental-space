import { describe, it, expect } from 'vitest';
import {
  QUESTIONS,
  MAX_SCORE,
  scoreAnswers,
  levelFor,
  LEVELS,
} from '../../src/js/modules/assessment.js';
import { renderAssessmentResult } from '../../src/js/pages/herramientas.js';

describe('assessment.js', () => {
  it('tiene 8 preguntas', () => {
    expect(QUESTIONS).toHaveLength(8);
    expect(MAX_SCORE).toBe(24);
  });

  it('suma respuestas válidas y rechaza incompletas', () => {
    expect(scoreAnswers(Array(8).fill('2'))).toBe(16);
    expect(scoreAnswers(Array(7).fill(1))).toBeNull();
    expect(scoreAnswers([...Array(7).fill(1), 9])).toBeNull();
  });

  it('asigna tres niveles', () => {
    expect(levelFor(0)).toBe('bajo');
    expect(levelFor(7)).toBe('bajo');
    expect(levelFor(8)).toBe('medio');
    expect(levelFor(15)).toBe('medio');
    expect(levelFor(16)).toBe('alto');
    expect(levelFor(24)).toBe('alto');
  });

  it('el resultado alto muestra de inmediato las líneas de ayuda', () => {
    const nodes = renderAssessmentResult('alto');
    expect(nodes.some((n) => n.querySelector?.('a[href="tel:8009112000"]'))).toBe(true);
  });

  it('todos los resultados dicen que no es un diagnóstico', () => {
    for (const level of Object.keys(LEVELS)) {
      const text = renderAssessmentResult(level)
        .map((n) => n.textContent)
        .join(' ');
      expect(text).toMatch(/no es un diagnóstico/i);
    }
  });
});
