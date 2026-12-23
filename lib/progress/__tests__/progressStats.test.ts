import type { WorkoutSession } from '@/types/workout';

import {
  getBodyPartSetCounts,
  getExerciseRecords,
  getWeeklyVolumeKg,
} from '../progressStats';

const makeSession = (
  id: string,
  startedAt: string,
  exercises: WorkoutSession['exercises']
): WorkoutSession => ({
  id,
  title: id,
  bodyParts: Array.from(new Set(exercises.map((e) => e.bodyPart))),
  exercises,
  visibility: 'private',
  startedAt,
  completedAt: startedAt,
  updatedAt: startedAt,
});

describe('progressStats', () => {
  it('returns empty/zero structures when there are no sessions', () => {
    const weeks = getWeeklyVolumeKg([], 4, Date.parse('2026-12-23T12:00:00Z'));
    expect(weeks).toHaveLength(4);
    expect(weeks.every((w) => w.volumeKg === 0)).toBe(true);
    expect(getBodyPartSetCounts([])).toEqual({});
    expect(getExerciseRecords([])).toEqual([]);
  });

  it('aggregates weekly volume from completed sets only', () => {
    const now = Date.parse('2026-12-23T12:00:00Z'); // Wednesday
    const sessions = [
      makeSession('s1', '2026-12-22T10:00:00Z', [
        {
          id: 'e1',
          name: 'Bench Press',
          bodyPart: 'chest',
          restSeconds: 90,
          sets: [
            { id: '1', weightKg: 100, reps: 5, completed: true },
            { id: '2', weightKg: 200, reps: 1, completed: false },
          ],
        },
      ]),
      makeSession('s2', '2026-12-14T10:00:00Z', [
        {
          id: 'e2',
          name: 'Squat',
          bodyPart: 'legs',
          restSeconds: 120,
          sets: [{ id: '3', weightKg: 80, reps: 10, completed: true }],
        },
      ]),
    ];

    const weeks = getWeeklyVolumeKg(sessions, 4, now);
    expect(weeks).toHaveLength(4);
    expect(weeks[2].volumeKg).toBe(800);
    expect(weeks[3].volumeKg).toBe(500);
    expect(weeks[0].volumeKg).toBe(0);
  });

  it('counts completed sets per body part', () => {
    const sessions = [
      makeSession('s1', '2026-12-22T10:00:00Z', [
        {
          id: 'e1',
          name: 'Bench',
          bodyPart: 'chest',
          restSeconds: 0,
          sets: [
            { id: '1', weightKg: 60, reps: 8, completed: true },
            { id: '2', weightKg: 60, reps: 8, completed: false },
          ],
        },
        {
          id: 'e2',
          name: 'Squat',
          bodyPart: 'legs',
          restSeconds: 0,
          sets: [
            { id: '3', weightKg: 100, reps: 5, completed: true },
            { id: '4', weightKg: 100, reps: 5, completed: true },
          ],
        },
      ]),
    ];

    expect(getBodyPartSetCounts(sessions)).toEqual({ chest: 1, legs: 2 });
  });

  it('computes PRs case-insensitively and ignores incomplete sets', () => {
    const sessions = [
      makeSession('s1', '2026-12-20T10:00:00Z', [
        {
          id: 'e1',
          name: '  Bench Press ',
          bodyPart: 'chest',
          restSeconds: 90,
          sets: [
            { id: '1', weightKg: 90, reps: 5, completed: true },
            { id: '2', weightKg: 250, reps: 1, completed: false },
          ],
        },
      ]),
      makeSession('s2', '2026-12-22T10:00:00Z', [
        {
          id: 'e2',
          name: 'bench press',
          bodyPart: 'chest',
          restSeconds: 90,
          sets: [{ id: '3', weightKg: 100, reps: 5, completed: true }],
        },
      ]),
    ];

    const records = getExerciseRecords(sessions);
    expect(records).toHaveLength(1);
    expect(records[0].maxWeightKg).toBe(100);
    expect(records[0].maxSetVolumeKg).toBe(500);
    expect(records[0].best1RmKg).toBeCloseTo(100 * (1 + 5 / 30), 4);
  });
});
