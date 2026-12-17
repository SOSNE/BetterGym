import AsyncStorage from '@react-native-async-storage/async-storage';

// Native File API is unavailable in jest; tests only need bytes().
jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    async bytes() {
      return new Uint8Array([1, 2, 3]);
    }
  },
}));

import {
  deleteRemoteSession,
  pullRemoteSessions,
  pushSession,
  syncWorkoutsOnLaunch,
} from '../workoutSync';

import { getSupabaseClient, type MobileSupabaseClient } from '@/lib/supabase';
import {
  loadWorkoutSessions,
  markSessionSynced,
  saveWorkoutSession,
} from '@/lib/storage/workoutsStorage';
import type { WorkoutSession } from '@/types/workout';

jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));
jest.mock('@/lib/storage/workoutsStorage', () => ({
  loadWorkoutSessions: jest.fn(),
  markSessionSynced: jest.fn(async () => undefined),
  saveWorkoutSession: jest.fn(async () => []),
}));

const USER = { id: 'u1', email: 'a@b.co' };

const SESSION: WorkoutSession = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Push',
  bodyParts: ['chest'],
  exercises: [
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Bench Press',
      bodyPart: 'chest',
      restSeconds: 120,
      note: 'paused',
      sets: [
        { id: '33333333-3333-4333-8333-333333333333', weightKg: 100, reps: 5, completed: true, rpe: 8.5 },
        { id: '44444444-4444-4444-8444-444444444444', weightKg: 95, reps: 6, completed: true },
      ],
    },
  ],
  visibility: 'private',
  startedAt: '2026-12-16T10:00:00.000Z',
  completedAt: '2026-12-16T10:45:00.000Z',
  updatedAt: '2026-12-16T10:45:00.000Z',
  note: 'Felt strong',
  photoUrl: 'file:///cache/pick-123.jpg',
};

/** Client fake recording writes per table and serving pull reads. */
type FakeRows = {
  workoutRows?: Array<Record<string, unknown>>;
  exerciseRows?: Array<Record<string, unknown>>;
  setRows?: Array<Record<string, unknown>>;
  deleteFails?: boolean;
};
function makeSyncClient(
  { workoutRows = [], exerciseRows = [], setRows = [], deleteFails = false }: FakeRows = {}
) {
  const calls: Record<string, unknown[]> = {
    workouts: [],
    workout_exercises: [],
    workout_sets: [],
    photoUploads: [],
    photoRemoves: [],
  };
  const client = {
    auth: {
      getUser: jest.fn(
        async (): Promise<{ data: { user: { id: string; email: string } | null } }> => ({
          data: { user: USER },
        })
      ),
    },
    storage: {
      from: () => ({
        upload: async (path: string, bytes: Uint8Array, options: Record<string, unknown>) => {
          calls.photoUploads.push({ path, bytesLength: bytes.length, options });
          return { error: null };
        },
        remove: async (paths: string[]) => {
          calls.photoRemoves.push(...paths);
          return { error: null, data: [] };
        },
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://bettergym.supabase.co/storage/v1/object/public/workout-photos/${path}` },
        }),
      }),
    },
    from: jest.fn((table: string) => {
      if (table === 'workouts') {
        return {
          upsert: async (values: unknown) => {
            calls.workouts.push(values);
            return { error: null };
          },
          delete: () => ({
            eq: async (column: string, value: string) => {
              calls.workouts.push({ delete: true, column, value });
              return { error: deleteFails ? new Error('offline') : null };
            },
          }),
          select: () => ({
            eq: async () => ({ data: workoutRows, error: null }),
          }),
        };
      }
      if (table === 'workout_exercises') {
        return {
          upsert: async (values: unknown) => {
            calls.workout_exercises.push(values);
            return { error: null };
          },
          delete: () => ({
            eq: async (column: string, value: string) => {
              calls.workout_exercises.push({ delete: true, column, value });
              return { error: null };
            },
          }),
          // supabase filter builders are sync: eq() returns the order() builder
          select: () => ({
            eq: () => ({
              order: async () => ({ data: exerciseRows, error: null }),
            }),
          }),
        };
      }
      return {
        upsert: async (values: unknown) => {
          calls.workout_sets.push(values);
          return { error: null };
        },
        select: () => ({
          in: () => ({
            order: async () => ({ data: setRows, error: null }),
          }),
        }),
      };
    }),
  };
  return { client, calls };
}

describe('workoutSync', () => {
  beforeEach(() => {
    (getSupabaseClient as jest.Mock).mockReset();
    (loadWorkoutSessions as jest.Mock).mockReset().mockResolvedValue([]);
    (saveWorkoutSession as jest.Mock).mockReset().mockResolvedValue([]);
    (markSessionSynced as jest.Mock).mockClear();
    return AsyncStorage.clear(); // pending-delete queue must not leak between tests
  });

  it('pushes a session to all three tables, clearing replaced children first', async () => {
    const { client, calls } = makeSyncClient();
    await expect(pushSession(SESSION, client as unknown as MobileSupabaseClient)).resolves.toBe(true);
    expect(calls.workouts).toHaveLength(1);
    expect(calls.workouts[0]).toMatchObject({
      id: SESSION.id,
      user_id: USER.id,
      title: 'Push',
      note: 'Felt strong',
      photo_path: `${USER.id}/${SESSION.id}.jpg`,
    });
    expect(calls.photoUploads[0]).toMatchObject({
      path: `${USER.id}/${SESSION.id}.jpg`,
      bytesLength: 3,
      options: { contentType: 'image/jpeg', upsert: true },
    });
    // old children (e.g. an exercise removed in an edit) must not survive remotely
    expect(calls.workout_exercises[0]).toEqual({
      delete: true,
      column: 'workout_id',
      value: SESSION.id,
    });
    expect(calls.workout_exercises[1]).toEqual([
      expect.objectContaining({
        id: SESSION.exercises[0].id,
        workout_id: SESSION.id,
        name: 'Bench Press',
        note: 'paused',
        sort_order: 0,
      }),
    ]);
    expect(calls.workout_sets[0]).toEqual([
      expect.objectContaining({ weight_kg: 100, reps: 5, rpe: 8.5, sort_order: 0 }),
      expect.objectContaining({ weight_kg: 95, reps: 6, sort_order: 1 }),
    ]);
    expect(markSessionSynced).toHaveBeenCalledWith(SESSION.id);
  });

  it('is a silent no-op without a configured client', async () => {
    (getSupabaseClient as jest.Mock).mockReturnValue(null);
    await expect(pushSession(SESSION)).resolves.toBe(false);
    await expect(pullRemoteSessions()).resolves.toBe(0);
    await expect(deleteRemoteSession('x')).resolves.toBe(false);
    await expect(syncWorkoutsOnLaunch()).resolves.toBeUndefined();
    expect(markSessionSynced).not.toHaveBeenCalled();
    expect(saveWorkoutSession).not.toHaveBeenCalled();
  });

  it('repeated push of the same session is idempotent (same upserts, no duplicates)', async () => {
    const { client, calls } = makeSyncClient();
    await pushSession(SESSION, client as unknown as MobileSupabaseClient);
    await pushSession(SESSION, client as unknown as MobileSupabaseClient);
    expect(calls.workouts).toHaveLength(2);
    expect(calls.workouts[0]).toEqual(calls.workouts[1]);
    expect(calls.workout_sets[0]).toEqual(calls.workout_sets[1]);
  });

  it('pushes a session without a photo as null and removes the old Storage object', async () => {
    const { client, calls } = makeSyncClient();
    const noPhoto = { ...SESSION, photoUrl: undefined };
    await expect(pushSession(noPhoto, client as unknown as MobileSupabaseClient)).resolves.toBe(true);
    expect((calls.workouts[0] as { photo_path: string | null }).photo_path).toBeNull();
    expect(calls.photoRemoves).toEqual([`${USER.id}/${SESSION.id}.jpg`]);
    expect(calls.photoUploads).toHaveLength(0);
  });

  it('skips the upload when the photo is already a Storage URL (pulled session)', async () => {
    const { client, calls } = makeSyncClient();
    const remotePhoto = {
      ...SESSION,
      photoUrl: 'https://bettergym.supabase.co/storage/v1/object/public/workout-photos/u1/s1.jpg',
    };
    await expect(pushSession(remotePhoto, client as unknown as MobileSupabaseClient)).resolves.toBe(true);
    expect(calls.photoUploads).toHaveLength(0);
    expect(calls.photoRemoves).toHaveLength(0);
    expect((calls.workouts[0] as { photo_path: string }).photo_path).toBe(`${USER.id}/${SESSION.id}.jpg`);
  });

  it('does not push when signed out', async () => {
    const { client, calls } = makeSyncClient();
    client.auth.getUser.mockResolvedValueOnce({ data: { user: null } });
    await expect(pushSession(SESSION, client as unknown as MobileSupabaseClient)).resolves.toBe(false);
    expect(calls.workouts).toHaveLength(0);
  });

  it('deletes a remote session by id', async () => {
    const { client, calls } = makeSyncClient();
    await expect(deleteRemoteSession('remote-id', client as unknown as MobileSupabaseClient)).resolves.toBe(true);
    expect(calls.workouts[0]).toEqual({ delete: true, column: 'id', value: 'remote-id' });
  });

  it('queues a failed remote delete and retries it on the next launch sync', async () => {
    const failing = makeSyncClient({ deleteFails: true });
    await expect(
      deleteRemoteSession('gone-id', failing.client as unknown as MobileSupabaseClient)
    ).resolves.toBe(false);
    expect(failing.calls.workouts[0]).toEqual({ delete: true, column: 'id', value: 'gone-id' });

    // queued: the next launch sync retries the delete before pulling
    const ok = makeSyncClient();
    (getSupabaseClient as jest.Mock).mockReturnValue(ok.client as unknown as MobileSupabaseClient);
    await syncWorkoutsOnLaunch();
    expect(ok.calls.workouts[0]).toEqual({ delete: true, column: 'id', value: 'gone-id' });

    // once flushed, the queue is empty and the pull cannot resurrect the session
    expect(await AsyncStorage.getItem('bettergym:sync_queue:v1')).toBe(JSON.stringify([]));
  });

  it('keeps a queued delete when the retry fails again', async () => {
    const failing = makeSyncClient({ deleteFails: true });
    await expect(
      deleteRemoteSession('still-gone-id', failing.client as unknown as MobileSupabaseClient)
    ).resolves.toBe(false);

    const failingAgain = makeSyncClient({ deleteFails: true });
    (getSupabaseClient as jest.Mock).mockReturnValue(
      failingAgain.client as unknown as MobileSupabaseClient
    );
    await syncWorkoutsOnLaunch();
    expect(await AsyncStorage.getItem('bettergym:sync_queue:v1')).toBe(
      JSON.stringify(['still-gone-id'])
    );
  });

  it('pulls a remote session that is newer or missing locally, converting kg/rpe/note', async () => {
    const { client } = makeSyncClient({
      workoutRows: [
        {
          id: SESSION.id,
          title: 'Push',
          body_parts: ['chest'],
          visibility: 'private',
          started_at: '2026-12-16T10:00:00.000Z',
          completed_at: '2026-12-16T10:45:00.000Z',
          updated_at: '2026-12-16T11:45:00.000Z', // newer than local
          note: 'Remote note',
          photo_path: 'u-9/s-9.jpg',
        },
      ],
      exerciseRows: [
        {
          id: SESSION.exercises[0].id,
          name: 'Bench Press',
          body_part: 'chest',
          rest_seconds: 120,
          note: 'paused',
          sort_order: 0,
        },
      ],
      setRows: [
        {
          id: SESSION.exercises[0].sets[0].id,
          exercise_id: SESSION.exercises[0].id,
          weight_kg: '100.000', // pg numeric arrives as string
          reps: 5,
          rpe: '8.5',
          sort_order: 0,
        },
      ],
    });
    (loadWorkoutSessions as jest.Mock).mockResolvedValueOnce([SESSION]); // local is older

    await expect(pullRemoteSessions(client as unknown as MobileSupabaseClient)).resolves.toBe(1);
    expect(saveWorkoutSession).toHaveBeenCalledTimes(1);
    const saved = (saveWorkoutSession as jest.Mock).mock.calls[0][0] as WorkoutSession;
    expect(saved).toMatchObject({
      id: SESSION.id,
      title: 'Push',
      startedAt: '2026-12-16T10:00:00.000Z',
    });
    expect(saved.exercises[0].note).toBe('paused');
    expect(saved.note).toBe('Remote note');
    expect(saved.exercises[0].sets[0].weightKg).toBe(100);
    expect(saved.exercises[0].sets[0].rpe).toBe(8.5);
    expect(saved.photoUrl).toBe(
      'https://bettergym.supabase.co/storage/v1/object/public/workout-photos/u-9/s-9.jpg'
    );
  });

  it('keeps the local copy when it is newer than remote (conflict)', async () => {
    const { client } = makeSyncClient({
      workoutRows: [
        {
          id: SESSION.id,
          title: 'Old remote',
          body_parts: ['chest'],
          visibility: 'private',
          started_at: '2026-12-16T10:00:00.000Z',
          completed_at: '2026-12-16T10:45:00.000Z',
          updated_at: '2026-12-16T09:00:00.000Z', // older than local
        },
      ],
    });
    (loadWorkoutSessions as jest.Mock).mockResolvedValueOnce([SESSION]);

    await expect(pullRemoteSessions(client as unknown as MobileSupabaseClient)).resolves.toBe(0);
    expect(saveWorkoutSession).not.toHaveBeenCalled();
  });

  it('syncWorkoutsOnLaunch pushes unsynced local sessions then pulls', async () => {
    const { client, calls } = makeSyncClient();
    (getSupabaseClient as jest.Mock).mockReturnValue(client as unknown as MobileSupabaseClient);
    const unsynced: WorkoutSession = { ...SESSION };
    const synced: WorkoutSession = { ...SESSION, id: '55555555-5555-4555-8555-555555555555', syncedAt: '2026-12-16T12:00:00.000Z' };
    (loadWorkoutSessions as jest.Mock).mockResolvedValue([unsynced, synced]);

    await syncWorkoutsOnLaunch();
    // only the unsynced session was pushed, then the pull ran
    expect(calls.workouts).toHaveLength(1);
    expect((calls.workouts[0] as { id: string }).id).toBe(SESSION.id);
    expect(saveWorkoutSession).not.toHaveBeenCalled(); // pull found nothing new
  });
});