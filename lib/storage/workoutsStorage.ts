import AsyncStorage from '@react-native-async-storage/async-storage';

import { parseRpe } from '@/lib/workouts/previousSets';
import {
  BODY_PART_IDS,
  type BodyPartId,
  type WorkoutExercise,
  type WorkoutSession,
  type WorkoutSet,
  type WorkoutVisibility,
} from '@/types/workout';

export const WORKOUTS_STORAGE_KEY = 'bettergym:workouts:v1';

/** UUID v4 for session/exercise/set ids: the DB primary keys are uuid. */
let fallbackCounter = 0;

export function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // shortcut: fallback only where crypto.randomUUID is missing; monotonic counter prevents same-ms collisions
  const rand = Math.floor(Math.random() * 0xffffffff).toString(16).padStart(8, '0');
  const seq = (fallbackCounter++ & 0xffff).toString(16).padStart(4, '0');
  return `${rand}-${seq}-4000-8000-${Date.now().toString(16).padStart(12, '0')}`;
}

function isBodyPartId(value: unknown): value is BodyPartId {
  return typeof value === 'string' && (BODY_PART_IDS as readonly string[]).includes(value);
}

function isVisibility(value: unknown): value is WorkoutVisibility {
  return value === 'private' || value === 'friends';
}

function sanitizeSet(raw: unknown): WorkoutSet | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (
    typeof record.id !== 'string' ||
    typeof record.weightKg !== 'number' ||
    !Number.isFinite(record.weightKg) ||
    record.weightKg < 0 ||
    typeof record.reps !== 'number' ||
    !Number.isFinite(record.reps) ||
    record.reps < 1
  ) {
    return null;
  }
  return {
    id: record.id,
    weightKg: record.weightKg,
    reps: Math.round(record.reps),
    completed: Boolean(record.completed),
    ...(typeof record.rpe === 'number' && typeof parseRpe(String(record.rpe)) === 'number'
      ? { rpe: record.rpe }
      : {}),
  };
}

function sanitizeExercise(raw: unknown): WorkoutExercise | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.id !== 'string' || typeof record.name !== 'string' || !record.name.trim()) {
    return null;
  }
  const restSeconds =
    typeof record.restSeconds === 'number' &&
    Number.isFinite(record.restSeconds) &&
    record.restSeconds >= 0
      ? Math.round(record.restSeconds)
      : 90;
  const sets = Array.isArray(record.sets)
    ? record.sets.map(sanitizeSet).filter((s): s is WorkoutSet => s !== null)
    : [];

  return {
    id: record.id,
    name: record.name.trim(),
    bodyPart: isBodyPartId(record.bodyPart) ? record.bodyPart : 'chest',
    restSeconds,
    ...(typeof record.note === 'string' && record.note.trim()
      ? { note: record.note.slice(0, 500) }
      : {}),
    sets,
  };
}

function sanitizeSession(raw: unknown): WorkoutSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.id !== 'string' || typeof record.title !== 'string') {
    return null;
  }
  const exercises = Array.isArray(record.exercises)
    ? record.exercises.map(sanitizeExercise).filter((e): e is WorkoutExercise => e !== null)
    : [];
  const bodyParts = Array.isArray(record.bodyParts)
    ? record.bodyParts.filter(isBodyPartId)
    : [];
  const startedAt =
    typeof record.startedAt === 'string' ? record.startedAt : new Date(0).toISOString();

  return {
    id: record.id,
    title: record.title.trim() || 'Workout',
    bodyParts,
    exercises,
    visibility: isVisibility(record.visibility) ? record.visibility : 'private',
    startedAt,
    completedAt: typeof record.completedAt === 'string' ? record.completedAt : null,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : startedAt,
    ...(typeof record.syncedAt === 'string' ? { syncedAt: record.syncedAt } : {}),
    ...(typeof record.note === 'string' && record.note.trim() ? { note: record.note.slice(0, 500) } : {}),
    ...(typeof record.photoUrl === 'string' && record.photoUrl.trim()
      ? { photoUrl: record.photoUrl.trim().slice(0, 500) }
      : {}),
  };
}

function sortSessionsNewestFirst(sessions: WorkoutSession[]): WorkoutSession[] {
  return [...sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

let pendingWrite: Promise<void> = Promise.resolve();

async function readSessionsRaw(): Promise<WorkoutSession[]> {
  try {
    const raw = await AsyncStorage.getItem(WORKOUTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortSessionsNewestFirst(
      parsed.map(sanitizeSession).filter((s): s is WorkoutSession => s !== null)
    );
  } catch {
    return [];
  }
}

async function persistSessions(sessions: WorkoutSession[]): Promise<void> {
  try {
    await AsyncStorage.setItem(WORKOUTS_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Keep offline UI responsive if storage write fails temporarily.
  }
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const result = pendingWrite.then(fn, fn);
  pendingWrite = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export async function loadWorkoutSessions(): Promise<WorkoutSession[]> {
  await pendingWrite;
  return readSessionsRaw();
}

export async function saveWorkoutSession(session: WorkoutSession): Promise<WorkoutSession[]> {
  return enqueue(async () => {
    const current = await readSessionsRaw();
    const sanitized = sanitizeSession({
      ...session,
      updatedAt: new Date().toISOString(),
    });
    if (!sanitized) return current;

    const next = sortSessionsNewestFirst([
      sanitized,
      ...current.filter((item) => item.id !== sanitized.id),
    ]);
    await persistSessions(next);
    return next;
  });
}

export async function deleteWorkoutSession(sessionId: string): Promise<WorkoutSession[]> {
  return enqueue(async () => {
    const current = await readSessionsRaw();
    const next = current.filter((item) => item.id !== sessionId);
    await persistSessions(next);
    return next;
  });
}

/** Stamps a session as pushed to Supabase (sync marker; does not touch updatedAt). */
export async function markSessionSynced(sessionId: string): Promise<void> {
  await enqueue(async () => {
    const current = await readSessionsRaw();
    const next = current.map((item) =>
      item.id === sessionId ? { ...item, syncedAt: new Date().toISOString() } : item
    );
    await persistSessions(next);
  });
}

export async function resetWorkoutSessions(): Promise<WorkoutSession[]> {
  return enqueue(async () => {
    try {
      await AsyncStorage.removeItem(WORKOUTS_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors.
    }
    return [];
  });
}
