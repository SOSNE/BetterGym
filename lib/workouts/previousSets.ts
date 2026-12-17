import type { WorkoutSession, WorkoutSet } from '@/types/workout';

const normalize = (name: string) => name.trim().toLowerCase();

/**
 * One-scan-per-name accessor over the done sets of the newest matching
 * session. Cheap to call for every set row of the same exercise.
 */
export function getPreviousSetsByExercise(
  sessions: WorkoutSession[]
): (exerciseName: string) => WorkoutSet[] | undefined {
  const cache = new Map<string, WorkoutSet[] | undefined>();
  return (exerciseName) => {
    const key = normalize(exerciseName);
    if (!cache.has(key)) {
      const latest = sessions
        .filter((s) => s.completedAt && s.exercises.some((e) => normalize(e.name) === key))
        .sort((a, b) => (a.completedAt as string).localeCompare(b.completedAt as string))
        .pop();
      const done = latest?.exercises
        .filter((e) => normalize(e.name) === key)
        .flatMap((e) => e.sets)
        .filter((s) => s.completed);
      cache.set(key, done);
    }
    return cache.get(key);
  };
}

/** Same-numbered done set of the exercise in the newest finished session, or null. */
export function getPreviousSet(
  sessions: WorkoutSession[],
  exerciseName: string,
  setIndex: number
): WorkoutSet | null {
  return getPreviousSetsByExercise(sessions)(exerciseName)?.[setIndex] ?? null;
}

/** '' -> undefined (no RPE); 1-10 in 0.5 steps -> number; anything else -> null (invalid). */
export function parseRpe(text: string): number | undefined | null {
  const trimmed = text.trim();
  if (trimmed === '') return undefined;
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) && value >= 1 && value <= 10 && value * 2 === Math.round(value * 2)
    ? value
    : null;
}
