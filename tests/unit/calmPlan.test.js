import { describe, it, expect } from 'vitest';
import { sanitizePlan, isEmptyPlan, planToText, FIELD_MAX } from '../../src/js/modules/calmPlan.js';

describe('calmPlan.js', () => {
  it('limpia el plan guardado', () => {
    const plan = sanitizePlan({
      calma: 'Música',
      personas: 5,
      extra: 'x',
      lugares: 'a'.repeat(900),
    });
    expect(plan.calma).toBe('Música');
    expect(plan.personas).toBe('');
    expect(plan.lugares).toHaveLength(FIELD_MAX);
    expect(plan).not.toHaveProperty('extra');
  });

  it('detecta un plan vacío', () => {
    expect(isEmptyPlan(sanitizePlan({}))).toBe(true);
    expect(isEmptyPlan(sanitizePlan({ calma: ' caminar ' }))).toBe(false);
  });

  it('el texto descargable incluye las líneas de ayuda', () => {
    const text = planToText(sanitizePlan({ calma: 'Caminar' }), new Date(2026, 11, 3));
    expect(text).toContain('Caminar');
    expect(text).toContain('800 911 2000');
    expect(text).toContain('911');
  });
});
