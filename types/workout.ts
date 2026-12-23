export const BODY_PART_IDS = [
  'chest',
  'back',
  'legs',
  'shoulders',
  'arms',
  'core',
] as const;

export type BodyPartId = (typeof BODY_PART_IDS)[number];

export type WorkoutVisibility = 'private' | 'friends';

export interface WeightUnit {
  id: string;
  name: string;
  massKg: number;
  isBuiltin?: boolean;
  isPreset?: boolean;
}

export interface WeightUnitsState {
  selectedUnitId: string;
  customUnits: WeightUnit[];
}

export interface WorkoutSet {
  id: string;
  weightKg: number;
  reps: number;
  completed: boolean;
  rpe?: number;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  bodyPart: BodyPartId;
  restSeconds: number;
  note?: string;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  title: string;
  bodyParts: BodyPartId[];
  exercises: WorkoutExercise[];
  visibility: WorkoutVisibility;
  startedAt: string;
  completedAt: string | null;
  updatedAt: string;
  /** ISO stamp of the last successful push to Supabase; undefined = not synced yet. */
  syncedAt?: string;
  /** Free-form description written on finish. Local-only until the DB gets a column. */
  note?: string;
  /** Photo attached on finish: local `file://` URI or the public Storage URL after a pull. */
  photoUrl?: string;
}

/** A reusable workout template: exercises without logged sets. */
export interface WorkoutPlanExercise {
  id: string;
  name: string;
  bodyPart: BodyPartId;
  restSeconds: number;
  note?: string;
}

export interface WorkoutPlan {
  id: string;
  title: string;
  group?: string;
  exercises: WorkoutPlanExercise[];
  createdAt: string;
}
