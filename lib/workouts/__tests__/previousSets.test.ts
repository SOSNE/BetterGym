import type { WorkoutSession } from '@/types/workout';

import { getPreviousSet, parseRpe } from '../previousSets';

const session = (id: string, completedAt: string | null, name: string, weights: number[]): WorkoutSession => ({
  id,
  title: id,
  bodyParts: ['chest'],
  visibility: 'private',
  startedAt: completedAt ?? '2026-01-01T00:00:00Z',
  completedAt,
  updatedAt: completedAt ?? '2026-01-01T00:00:00Z',
  exercises: [
    {
      id: `${id}-e`,
      name,
      bodyPart: 'chest',
      restSeconds: 0,
      sets: weights.map((w, i) => ({ id: `${id}-s${i}`, weightKg: w, reps: 8, completed: w > 0 })),
    },
  ],
});

describe('getPreviousSet', () => {
  const sessions = [
    session('old', '2026-01-02T00:00:00Z', 'Bench', [50, 50]),
    session('new', '2026-02-02T00:00:00Z', ' bench ', [60, 62]),
    session('draft', null, 'Bench', [99]),
  ];

  it('uses the newest finished session and matches names loosely', () => {
    expect(getPreviousSet(sessions, 'BENCH', 0)?.weightKg).toBe(60);
    expect(getPreviousSet(sessions, 'Bench', 1)?.weightKg).toBe(62);
  });

  it('returns null without data or beyond the previous set count', () => {
    expect(getPreviousSet(sessions, 'Squat', 0)).toBeNull();
    expect(getPreviousSet(sessions, 'Bench', 2)).toBeNull();
  });

  it('counts only done sets', () => {
    const s = [session('a', '2026-03-01T00:00:00Z', 'Row', [0, 40])];
    expect(getPreviousSet(s, 'Row', 0)?.weightKg).toBe(40);
  });
});

describe('parseRpe', () => {
  it('accepts empty, 1-10 in 0.5 steps and a comma', () => {
    expect(parseRpe('')).toBeUndefined();
    expect(parseRpe('8,5')).toBe(8.5);
    expect(parseRpe('10')).toBe(10);
  });
  it('rejects out of range and wrong step', () => {
    expect(parseRpe('11')).toBeNull();
    expect(parseRpe('0')).toBeNull();
    expect(parseRpe('7,3')).toBeNull();
    expect(parseRpe('abc')).toBeNull();
  });
});
