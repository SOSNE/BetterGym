import type { BodyPartId } from '@/types/workout';

/**
 * One raw entry of the open `yuhonas/free-exercise-db` dataset
 * (dist/exercises.json, Unlicense), bundled at assets/data/exercises.json.
 */
export interface FreeExerciseDbEntry {
  id?: string;
  name: string;
  force?: string;
  level?: string;
  mechanic?: string;
  equipment?: string;
  primaryMuscles: string[];
  secondaryMuscles?: string[];
  instructions: string[];
  category?: string;
  images?: string[];
}

/**
 * Library exercise built from the dataset by the adapter in
 * lib/exercises/exerciseLibrary.ts. `video` is the numeric asset handle of a
 * local MP4 from assets/videos/, set only when the dataset name matches it.
 * `namePl`/`instructionsPl` come from locales/exercises-pl.json and are shown
 * when the app language is Polish; otherwise the dataset (English) text is used.
 */
export interface LibraryExercise {
  id: string;
  name: string;
  bodyPart: BodyPartId;
  defaultRestSeconds: number;
  instructions: string[];
  imageUrls: string[];
  video?: number;
  namePl?: string;
  instructionsPl?: string[];
}

/** Polish translation of one dataset entry, keyed by its `id`. */
export interface ExercisePl {
  name: string;
  instructions: string[];
}
