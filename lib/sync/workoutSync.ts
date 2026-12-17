import AsyncStorage from '@react-native-async-storage/async-storage';
import { File } from 'expo-file-system';

import { getSupabaseClient, type MobileSupabaseClient } from '@/lib/supabase';
import { SYNC_QUEUE_STORAGE_KEY } from '@/lib/storage/preferencesStorage';
import {
  loadWorkoutSessions,
  markSessionSynced,
  saveWorkoutSession,
} from '@/lib/storage/workoutsStorage';
import type { WorkoutSession } from '@/types/workout';

type SupabaseClientLike = MobileSupabaseClient;

/** Public bucket (read for anyone with the URL); writes are owner-only via RLS. */
const PHOTO_BUCKET = 'workout-photos';

/** Photos are stored as JPEG under one deterministic path per session. */
function photoPath(userId: string, sessionId: string): string {
  return `${userId}/${sessionId}.jpg`;
}

/** Row shape of the `workout_sets` pull (weight_kg/rpe arrive as strings from pg). */
type RemoteSetRow = {
  id: string;
  exercise_id: string;
  weight_kg: number;
  reps: number;
  sort_order: number;
  rpe: number | null;
};

async function signedInUser(client: SupabaseClientLike) {
  const { data } = await client.auth.getUser();
  return data.user;
}

/**
 * Pushes one finished session (workouts → workout_exercises → workout_sets),
 * idempotently by id. Returns true only after a complete, successful push.
 */
export async function pushSession(
  session: WorkoutSession,
  client: SupabaseClientLike | null = getSupabaseClient()
): Promise<boolean> {
  if (!client) return false;
  const user = await signedInUser(client);
  if (!user) return false;

  if (session.photoUrl?.startsWith('file:')) {
    // Picker files live in the clearable cache; upload the bytes as JPEG.
    const bytes = await new File(session.photoUrl).bytes();
    const { error: uploadError } = await client.storage
      .from(PHOTO_BUCKET)
      .upload(photoPath(user.id, session.id), bytes, {
        contentType: 'image/jpeg',
        upsert: true,
      });
    if (uploadError) return false;
  } else if (!session.photoUrl) {
    // Photo removed in an edit: drop the old object so a pull cannot resurrect it.
    await client.storage
      .from(PHOTO_BUCKET)
      .remove([photoPath(user.id, session.id)])
      .catch(() => undefined);
  }

  const { error: workoutError } = await client.from('workouts').upsert({
    id: session.id,
    user_id: user.id,
    title: session.title,
    body_parts: session.bodyParts,
    visibility: session.visibility,
    started_at: session.startedAt,
    completed_at: session.completedAt,
    updated_at: session.updatedAt,
    ...(session.note ? { note: session.note } : {}),
    photo_path: session.photoUrl ? photoPath(user.id, session.id) : null,
  });
  if (workoutError) return false;

  // Upsert never deletes, so children dropped in an edit must be cleared
  // first — otherwise the next pull resurrects them (sets cascade on FK).
  const { error: clearError } = await client
    .from('workout_exercises')
    .delete()
    .eq('workout_id', session.id);
  if (clearError) return false;

  const exercises = session.exercises.map((exercise, index) => ({
    id: exercise.id,
    workout_id: session.id,
    name: exercise.name,
    body_part: exercise.bodyPart,
    rest_seconds: exercise.restSeconds,
    sort_order: index,
    ...(exercise.note ? { note: exercise.note } : {}),
  }));
  if (exercises.length > 0) {
    const { error } = await client.from('workout_exercises').upsert(exercises);
    if (error) return false;
  }

  const sets = session.exercises.flatMap((exercise) =>
    exercise.sets.map((set, index) => ({
      id: set.id,
      exercise_id: exercise.id,
      weight_kg: set.weightKg,
      reps: set.reps,
      completed: set.completed,
      sort_order: index,
      ...(set.rpe !== undefined ? { rpe: set.rpe } : {}),
    }))
  );
  if (sets.length > 0) {
    const { error } = await client.from('workout_sets').upsert(sets);
    if (error) return false;
  }

  await markSessionSynced(session.id);
  return true;
}

/** Deletes one session from Supabase (exercises/sets cascade), so pull cannot resurrect it.
 * A delete that could not run remotely is queued and retried on the next launch sync. */
export async function deleteRemoteSession(
  sessionId: string,
  client: SupabaseClientLike | null = getSupabaseClient()
): Promise<boolean> {
  const deleted = await remoteDelete(sessionId, client);
  if (!deleted) await queuePendingDelete(sessionId);
  return deleted;
}

async function remoteDelete(
  sessionId: string,
  client: SupabaseClientLike | null
): Promise<boolean> {
  if (!client) return false;
  const user = await signedInUser(client);
  if (!user) return false;
  const { error } = await client.from('workouts').delete().eq('id', sessionId);
  return !error;
}

async function loadPendingDeletes(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(SYNC_QUEUE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

async function savePendingDeletes(ids: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(SYNC_QUEUE_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Keep the delete flow responsive if storage write fails temporarily.
  }
}

async function queuePendingDelete(sessionId: string): Promise<void> {
  const pending = await loadPendingDeletes();
  if (!pending.includes(sessionId)) {
    await savePendingDeletes([...pending, sessionId]);
  }
}

/** Retries queued deletes before the pull: once they succeed, nothing can resurrect. */
async function flushPendingDeletes(client: SupabaseClientLike): Promise<void> {
  const pending = await loadPendingDeletes();
  if (pending.length === 0) return;
  const remaining: string[] = [];
  for (const id of pending) {
    if (!(await remoteDelete(id, client))) remaining.push(id);
  }
  await savePendingDeletes(remaining);
}

async function remoteToSession(
  client: SupabaseClientLike,
  workout: {
    id: string;
    title: string;
    body_parts: string[];
    visibility: string;
    started_at: string;
    completed_at: string | null;
    updated_at: string;
    note?: string | null;
    photo_path?: string | null;
  }
): Promise<WorkoutSession | null> {
  const { data: exerciseRows } = await client
    .from('workout_exercises')
    .select('id, name, body_part, rest_seconds, note, sort_order')
    .eq('workout_id', workout.id)
    .order('sort_order');
  if (!exerciseRows) return null;

  const exerciseIds = exerciseRows.map((row) => row.id);
  const setsByExercise = new Map<string, RemoteSetRow[]>();
  if (exerciseIds.length > 0) {
    const { data: setRows } = await client
      .from('workout_sets')
      .select('id, exercise_id, weight_kg, reps, rpe, sort_order')
      .in('exercise_id', exerciseIds)
      .order('sort_order');
    for (const row of setRows ?? []) {
      const list = setsByExercise.get(row.exercise_id) ?? [];
      // rpe may be absent (undefined) on the wire; normalize to DB NULL
      list.push({ ...row, rpe: row.rpe ?? null });
      setsByExercise.set(row.exercise_id, list);
    }
  }

  const exercises = exerciseRows.map((row) => ({
    id: row.id,
    name: row.name,
    bodyPart: row.body_part,
    restSeconds: row.rest_seconds,
    ...(row.note ? { note: row.note } : {}),
    sets: (setsByExercise.get(row.id) ?? []).map((set) => ({
      id: set.id,
      weightKg: Number(set.weight_kg),
      reps: set.reps,
      completed: true,
      ...(set.rpe !== null ? { rpe: Number(set.rpe) } : {}), // pg numeric arrives as string
    })),
  }));

  return {
    id: workout.id,
    title: workout.title,
    bodyParts: (workout.body_parts ?? []) as WorkoutSession['bodyParts'],
    exercises,
    visibility: workout.visibility as WorkoutSession['visibility'],
    startedAt: workout.started_at,
    completedAt: workout.completed_at,
    updatedAt: workout.updated_at,
    ...(workout.note ? { note: workout.note } : {}),
    ...(workout.photo_path
      ? { photoUrl: client.storage.from(PHOTO_BUCKET).getPublicUrl(workout.photo_path).data.publicUrl }
      : {}),
  };
}

/**
 * Pull at launch: remote sessions newer than their local copy (or missing
 * locally) overwrite local; sessions that exist only locally stay untouched.
 */
export async function pullRemoteSessions(
  client: SupabaseClientLike | null = getSupabaseClient()
): Promise<number> {
  if (!client) return 0;
  const user = await signedInUser(client);
  if (!user) return 0;

  const local = await loadWorkoutSessions();
  const localById = new Map(local.map((session) => [session.id, session]));
  const { data: rows, error } = await client
    .from('workouts')
    .select('id, title, body_parts, visibility, started_at, completed_at, updated_at, note, photo_path')
    .eq('user_id', user.id);
  if (error || !rows) return 0;

  let merged = 0;
  for (const row of rows) {
    const existing = localById.get(row.id);
    if (existing && existing.updatedAt >= row.updated_at) continue; // local is newer or equal
    const session = await remoteToSession(client, row);
    if (!session) continue;
    await saveWorkoutSession(session);
    merged += 1;
  }
  return merged;
}

/** Launch hook: push sessions saved offline, then pull, fire-and-forget. */
export async function syncWorkoutsOnLaunch(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const user = await signedInUser(client);
  if (!user) return;

  await flushPendingDeletes(client);
  const local = await loadWorkoutSessions();
  for (const session of local) {
    if (!session.syncedAt) await pushSession(session, client);
  }
  await pullRemoteSessions(client);
}