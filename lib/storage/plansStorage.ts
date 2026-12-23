import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  BODY_PART_IDS,
  type BodyPartId,
  type WorkoutPlan,
  type WorkoutPlanExercise,
} from '@/types/workout';

export const PLANS_STORAGE_KEY = 'bettergym:plans:v1';

function isBodyPartId(value: unknown): value is BodyPartId {
  return typeof value === 'string' && (BODY_PART_IDS as readonly string[]).includes(value);
}

function sanitizePlanExercise(raw: unknown): WorkoutPlanExercise | null {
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
      : 0;
  return {
    id: record.id,
    name: record.name.trim(),
    bodyPart: isBodyPartId(record.bodyPart) ? record.bodyPart : 'chest',
    restSeconds,
    ...(typeof record.note === 'string' && record.note.trim()
      ? { note: record.note.slice(0, 500) }
      : {}),
  };
}

function sanitizePlan(raw: unknown): WorkoutPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  if (typeof record.id !== 'string' || typeof record.title !== 'string' || !record.title.trim()) {
    return null;
  }
  const group =
    typeof record.group === 'string' && record.group.trim()
      ? record.group.trim().slice(0, 40)
      : undefined;
  return {
    id: record.id,
    title: record.title.trim(),
    ...(group ? { group } : {}),
    exercises: Array.isArray(record.exercises)
      ? record.exercises.map(sanitizePlanExercise).filter((e): e is WorkoutPlanExercise => e !== null)
      : [],
    createdAt: typeof record.createdAt === 'string' ? record.createdAt : new Date(0).toISOString(),
  };
}

async function readPlansRaw(): Promise<WorkoutPlan[]> {
  try {
    const raw = await AsyncStorage.getItem(PLANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizePlan).filter((p): p is WorkoutPlan => p !== null);
  } catch {
    return [];
  }
}

async function persistPlans(plans: WorkoutPlan[]): Promise<void> {
  try {
    await AsyncStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans));
  } catch {
    // Keep the UI responsive if a storage write fails temporarily.
  }
}

export async function loadPlans(): Promise<WorkoutPlan[]> {
  return readPlansRaw();
}

export async function savePlan(plan: WorkoutPlan): Promise<WorkoutPlan[]> {
  const current = await readPlansRaw();
  const next = [plan, ...current.filter((p) => p.id !== plan.id)];
  await persistPlans(next);
  return next;
}

export async function deletePlan(planId: string): Promise<WorkoutPlan[]> {
  const current = await readPlansRaw();
  const next = current.filter((p) => p.id !== planId);
  await persistPlans(next);
  return next;
}

export async function resetPlans(): Promise<WorkoutPlan[]> {
  try {
    await AsyncStorage.removeItem(PLANS_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors.
  }
  return [];
}