import { describe, it, expect } from 'vitest';
import {
  validateEntry,
  createEntry,
  sanitizeEntries,
  dailySeries,
  currentStreak,
  csvCell,
  toCSV,
  dayKey,
} from '../../src/js/modules/moodTracker.js';

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h).toISOString();
const entry = (mood, createdAt, extra = {}) => ({
  id: createdAt,
  mood,
  emotion: '',
  note: '',
  createdAt,
  ...extra,
});

describe('moodTracker.js', () => {
  it('valida ánimo, emoción y largo de la nota', () => {
    expect(validateEntry({ mood: 3 })).toEqual([]);
    expect(validateEntry({ mood: 0 })).toHaveLength(1);
    expect(validateEntry({ mood: 4, emotion: 'Inventada' })).toHaveLength(1);
    expect(validateEntry({ mood: 4, note: 'x'.repeat(501) })).toHaveLength(1);
  });

  it('crea entradas con id y fecha', () => {
    const e = createEntry(
      { mood: '5', emotion: 'Contento/a', note: '  hola  ' },
      new Date(2026, 11, 3),
    );
    expect(e.mood).toBe(5);
    expect(e.note).toBe('hola');
    expect(e.id).toBeTruthy();
    expect(() => createEntry({ mood: 9 })).toThrow();
  });

  it('descarta datos dañados', () => {
    expect(sanitizeEntries('basura')).toEqual([]);
    expect(sanitizeEntries([entry(3, at(2026, 12, 1)), { mood: 'x' }, null])).toHaveLength(1);
  });

  it('usa la fecha local, no UTC', () => {
    expect(dayKey(new Date(2026, 11, 3, 23, 30))).toBe('2026-12-03');
  });

  it('promedia por día y deja huecos sin registro', () => {
    const today = new Date(2026, 11, 3);
    const { values } = dailySeries(
      [entry(2, at(2026, 12, 3, 9)), entry(4, at(2026, 12, 3, 20)), entry(5, at(2026, 12, 1))],
      7,
      today,
    );
    expect(values).toHaveLength(7);
    expect(values[6]).toBe(3);
    expect(values[5]).toBeNull();
    expect(values[4]).toBe(5);
  });

  it('cuenta la racha de días seguidos', () => {
    const today = new Date(2026, 11, 7);
    const week = [1, 2, 3, 4, 5, 6, 7].map((d) => entry(3, at(2026, 12, d)));
    expect(currentStreak(week, today)).toBe(7);
    expect(currentStreak(week.slice(0, 6), today)).toBe(6); // hoy aún sin registro: cuenta hasta ayer
    expect(currentStreak([entry(3, at(2026, 12, 1))], today)).toBe(0);
  });

  it('el CSV escapa comillas y evita fórmulas de Excel', () => {
    expect(csvCell('hola, "amigo"')).toBe('"hola, ""amigo"""');
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    const csv = toCSV([entry(4, at(2026, 12, 2), { emotion: 'Tranquilo/a', note: 'buen día' })]);
    expect(csv.startsWith('﻿fecha,hora,animo')).toBe(true);
    expect(csv).toContain('2026-12-02');
    expect(csv).toContain('Tranquilo/a');
  });
});
