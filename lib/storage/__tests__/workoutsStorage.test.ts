import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  WEIGHT_UNITS_STORAGE_KEY,
  addCustomWeightUnit,
  loadWeightUnitsState,
  removeCustomWeightUnit,
  resetWeightUnitsState,
  setSelectedWeightUnit,
} from '@/lib/storage/unitsStorage';
import {
  WORKOUTS_STORAGE_KEY,
  deleteWorkoutSession,
  loadWorkoutSessions,
  makeId,
  resetWorkoutSessions,
  saveWorkoutSession,
} from '@/lib/storage/workoutsStorage';
import type { WorkoutSession } from '@/types/workout';

describe('workoutsStorage and unitsStorage', () => {
  beforeEach(async () => {
    await resetWorkoutSessions();
    await resetWeightUnitsState();
  });

  it('persists workout sessions offline and falls back safely on corrupted JSON', async () => {
    const session: WorkoutSession = {
      id: 'w-1',
      title: 'Push Day',
      bodyParts: ['chest', 'shoulders'],
      exercises: [
        {
          id: 'ex-1',
          name: 'Bench Press',
          bodyPart: 'chest',
          restSeconds: 120,
          sets: [{ id: 's-1', weightKg: 100, reps: 5, completed: true }],
        },
      ],
      visibility: 'private',
      startedAt: '2026-12-15T10:00:00.000Z',
      completedAt: '2026-12-15T10:45:00.000Z',
      updatedAt: '2026-12-15T10:45:00.000Z',
    };

    await saveWorkoutSession(session);
    const loaded = await loadWorkoutSessions();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].exercises[0].sets[0].weightKg).toBe(100);

    await deleteWorkoutSession('w-1');
    expect(await loadWorkoutSessions()).toHaveLength(0);

    await AsyncStorage.setItem(WORKOUTS_STORAGE_KEY, '{broken-json');
    expect(await loadWorkoutSessions()).toEqual([]);
  });

  it('keeps valid rpe and note, drops invalid ones and loads old sessions without them', async () => {
    const ex = (sets: unknown[], note?: unknown) => ({ id: 'e', name: 'Row', bodyPart: 'back', restSeconds: 0, note, sets });
    const set = (id: string, rpe?: unknown) => ({ id, weightKg: 50, reps: 5, completed: true, rpe });
    await AsyncStorage.setItem(
      WORKOUTS_STORAGE_KEY,
      JSON.stringify([
        {
          id: 's1', title: 'T', bodyParts: ['back'], visibility: 'private',
          startedAt: '2026-01-01T00:00:00Z', completedAt: '2026-01-01T01:00:00Z', updatedAt: '2026-01-01T01:00:00Z',
          exercises: [ex([set('a', 8.5), set('b', 11), set('c', 7.3), set('d')], 'x'.repeat(600))],
        },
      ])
    );
    const [loaded] = await loadWorkoutSessions();
    const sets = loaded.exercises[0].sets;
    expect(sets.map((x) => x.rpe)).toEqual([8.5, undefined, undefined, undefined]);
    expect(sets).toHaveLength(4);
    expect(loaded.exercises[0].note).toHaveLength(500);
  });

  it('persists a session note and photoUrl on save, truncating and dropping blanks', async () => {
    const base: WorkoutSession = {
      id: 'w-2',
      title: 'Leg Day',
      bodyParts: ['legs'],
      exercises: [],
      visibility: 'private',
      startedAt: '2026-12-17T10:00:00.000Z',
      completedAt: '2026-12-17T11:00:00.000Z',
      updatedAt: '2026-12-17T11:00:00.000Z',
    };

    await saveWorkoutSession({
      ...base,
      note: 'y'.repeat(600),
      photoUrl: `file:///photos/${'z'.repeat(600)}.jpg`,
    });
    const [loaded] = await loadWorkoutSessions();
    expect(loaded.note).toHaveLength(500);
    expect(loaded.photoUrl).toHaveLength(500);

    await saveWorkoutSession({ ...base, note: '   ', photoUrl: '' });
    const [blank] = await loadWorkoutSessions();
    expect(blank.note).toBeUndefined();
    expect(blank.photoUrl).toBeUndefined();
  });

  it('persists custom weight units and falls back to kg on corrupted or removed unit', async () => {
    const afterAdd = await addCustomWeightUnit('Kettlebell', 16);
    expect(afterAdd.customUnits).toHaveLength(1);
    const customId = afterAdd.customUnits[0].id;

    const afterSelect = await setSelectedWeightUnit(customId);
    expect(afterSelect.selectedUnitId).toBe(customId);

    const afterRemove = await removeCustomWeightUnit(customId);
    expect(afterRemove.customUnits).toHaveLength(0);
    expect(afterRemove.selectedUnitId).toBe('kg');

    await expect(addCustomWeightUnit('Zero', 0)).rejects.toThrow('invalid_mass');

    await AsyncStorage.setItem(WEIGHT_UNITS_STORAGE_KEY, 'not-json');
    const fallback = await loadWeightUnitsState();
    expect(fallback.selectedUnitId).toBe('kg');
    expect(fallback.customUnits).toEqual([]);
  });

  it('generates distinct ids in the same millisecond without crypto.randomUUID', () => {
    const originalCrypto = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      const ids = Array.from({ length: 5 }, () => makeId());
      expect(new Set(ids).size).toBe(5);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: originalCrypto, configurable: true });
    }
  });
});
