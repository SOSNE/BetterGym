import { BODY_PART_IDS, type BodyPartId, type WorkoutSession } from '@/types/workout';

export interface WeeklyVolumePoint {
  weekStart: string;
  label: string;
  volumeKg: number;
}

export interface ExerciseRecord {
  key: string;
  name: string;
  bodyPart: BodyPartId;
  maxWeightKg: number;
  best1RmKg: number;
  maxSetVolumeKg: number;
  achievedAt: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

function startOfIsoWeekUtc(timestampMs: number): number {
  const date = new Date(timestampMs);
  const day = date.getUTCDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = (day + 6) % 7;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - diffToMonday);
}

function formatWeekLabel(weekStartMs: number): string {
  const date = new Date(weekStartMs);
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}.${mm}`;
}

function estimate1RmKg(weightKg: number, reps: number): number {
  if (reps <= 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/**
 * Aggregates completed-set volume in canonical kg into fixed weekly buckets
 * ending with the week containing `nowMs`.
 */
export function getWeeklyVolumeKg(
  sessions: readonly WorkoutSession[],
  weeks = 8,
  nowMs = Date.now()
): WeeklyVolumePoint[] {
  const safeWeeks = Math.max(1, Math.floor(weeks));
  const currentWeekStart = startOfIsoWeekUtc(nowMs);
  const firstWeekStart = currentWeekStart - (safeWeeks - 1) * WEEK_MS;
  const buckets = new Map<number, number>();

  for (let i = 0; i < safeWeeks; i++) {
    buckets.set(firstWeekStart + i * WEEK_MS, 0);
  }

  for (const session of sessions) {
    const parsed = Date.parse(session.startedAt);
    if (!Number.isFinite(parsed)) continue;
    const weekStart = startOfIsoWeekUtc(parsed);
    if (!buckets.has(weekStart)) continue;

    let sessionVolume = 0;
    for (const exercise of session.exercises) {
      for (const set of exercise.sets) {
        if (!set.completed) continue;
        sessionVolume += set.weightKg * set.reps;
      }
    }
    buckets.set(weekStart, (buckets.get(weekStart) ?? 0) + sessionVolume);
  }

  return Array.from(buckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([weekStartMs, volumeKg]) => ({
      weekStart: new Date(weekStartMs).toISOString().slice(0, 10),
      label: formatWeekLabel(weekStartMs),
      volumeKg,
    }));
}

/**
 * Counts completed sets per body part for silhouette intensity and summary rows.
 */
export function getBodyPartSetCounts(
  sessions: readonly WorkoutSession[]
): Partial<Record<BodyPartId, number>> {
  const counts: Partial<Record<BodyPartId, number>> = {};

  for (const session of sessions) {
    for (const exercise of session.exercises) {
      const done = exercise.sets.filter((set) => set.completed).length;
      if (done === 0) continue;
      counts[exercise.bodyPart] = (counts[exercise.bodyPart] ?? 0) + done;
    }
  }

  return counts;
}

/**
 * Computes personal records per exercise (matched case-insensitively on trimmed name)
 * using only completed sets. Returns records sorted by estimated 1RM descending.
 */
export function getExerciseRecords(sessions: readonly WorkoutSession[]): ExerciseRecord[] {
  const byKey = new Map<string, ExerciseRecord>();

  for (const session of sessions) {
    for (const exercise of session.exercises) {
      const key = exercise.name.trim().toLowerCase();
      if (!key) continue;

      for (const set of exercise.sets) {
        if (!set.completed || set.reps < 1) continue;

        const oneRm = estimate1RmKg(set.weightKg, set.reps);
        const setVolume = set.weightKg * set.reps;
        const existing = byKey.get(key);

        if (!existing) {
          byKey.set(key, {
            key,
            name: exercise.name.trim(),
            bodyPart: BODY_PART_IDS.includes(exercise.bodyPart) ? exercise.bodyPart : 'chest',
            maxWeightKg: set.weightKg,
            best1RmKg: oneRm,
            maxSetVolumeKg: setVolume,
            achievedAt: session.startedAt,
          });
          continue;
        }

        if (set.weightKg > existing.maxWeightKg) {
          existing.maxWeightKg = set.weightKg;
          existing.achievedAt = session.startedAt;
        }
        if (oneRm > existing.best1RmKg) {
          existing.best1RmKg = oneRm;
        }
        if (setVolume > existing.maxSetVolumeKg) {
          existing.maxSetVolumeKg = setVolume;
        }
      }
    }
  }

  return Array.from(byKey.values()).sort((a, b) => b.best1RmKg - a.best1RmKg);
}
