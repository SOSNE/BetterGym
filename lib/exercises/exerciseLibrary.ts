import type { BodyPartId } from '@/types/workout';
import type { ExercisePl, FreeExerciseDbEntry, LibraryExercise } from '@/types/exercise';
import { getSupabaseConfigStatus } from '@/lib/supabase';

/**
 * Adapter over the bundled open dataset (assets/data/exercises.json).
 * Single place to swap the catalog source later (e.g. ExerciseDB/RapidAPI):
 * change this file only, `LibraryExercise` and its callers stay untouched.
 */
const DATASET: readonly FreeExerciseDbEntry[] = require('../../assets/data/exercises.json');

/**
 * Dataset images live in the public `exercise-images` bucket of our own
 * Supabase Storage (copied once by supabase/scripts/copy-exercise-images.js);
 * without configured env they fall back to the upstream raw GitHub repo.
 */
const FALLBACK_IMAGE_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const SUPABASE_URL = getSupabaseConfigStatus().url;
const IMAGE_BASE = SUPABASE_URL
  ? `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/public/exercise-images/`
  : FALLBACK_IMAGE_BASE;

// primaryMuscles from the dataset -> app body parts. Entries whose first muscle
// is not in the table are skipped (today: none — every muscle maps).
const MUSCLE_TO_BODY_PART: Record<string, BodyPartId> = {
  chest: 'chest',
  lats: 'back',
  'middle back': 'back',
  'lower back': 'back',
  traps: 'back',
  quadriceps: 'legs',
  hamstrings: 'legs',
  calves: 'legs',
  glutes: 'legs',
  adductors: 'legs',
  abductors: 'legs',
  shoulders: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  abdominals: 'core',
  neck: 'core',
};

const normalizeName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

// Local demo MP4s, matched to dataset names after normalization
// (case/whitespace/punctuation-insensitive, singular or plural).
const VIDEO_BY_NAME: Record<string, number> = {
  [normalizeName('incline dumbbell press')]: require('../../assets/videos/incline-dumbbell-press.mp4'),
  [normalizeName('push up')]: require('../../assets/videos/push-up.mp4'),
  [normalizeName('pull up')]: require('../../assets/videos/pull-up.mp4'),
  [normalizeName('romanian deadlift')]: require('../../assets/videos/romanian-deadlift.mp4'),
  [normalizeName('leg press')]: require('../../assets/videos/leg-press.mp4'),
  [normalizeName('face pull')]: require('../../assets/videos/face-pull.mp4'),
  [normalizeName('hammer curl')]: require('../../assets/videos/hammer-curl.mp4'),
  [normalizeName('triceps pushdown')]: require('../../assets/videos/triceps-pushdown.mp4'),
  [normalizeName('plank')]: require('../../assets/videos/plank.mp4'),
  [normalizeName('crunch')]: require('../../assets/videos/crunch.mp4'),
  [normalizeName('hanging leg raise')]: require('../../assets/videos/hanging-leg-raise.mp4'),
  [normalizeName('russian twist')]: require('../../assets/videos/russian-twist.mp4'),
};

function videoFor(name: string): number | undefined {
  const n = normalizeName(name);
  return (
    VIDEO_BY_NAME[n] ??
    VIDEO_BY_NAME[n.replace(/e?s$/, '')] // dataset plural ("Pushups") -> local file
  );
}

function defaultRestSeconds(category?: string): number {
  if (category === 'strength' || category === 'powerlifting') return 120;
  if (category === 'stretching') return 30;
  return 60;
}

/** Polish translations, filled in batches in locales/exercises-pl.json (missing ids fall back to English). */
const TRANSLATIONS_PL: Record<string, ExercisePl> = require('../../locales/exercises-pl.json');

function toLibraryExercise(entry: FreeExerciseDbEntry): LibraryExercise | null {
  const bodyPart = MUSCLE_TO_BODY_PART[entry.primaryMuscles?.[0] ?? ''];
  if (!bodyPart) return null; // unmapped muscle (e.g. a new dataset field) — skip
  const video = videoFor(entry.name);
  const pl = TRANSLATIONS_PL[entry.id ?? ''];
  return {
    id: entry.id ?? normalizeName(entry.name),
    name: entry.name,
    bodyPart,
    defaultRestSeconds: defaultRestSeconds(entry.category),
    instructions: entry.instructions ?? [],
    imageUrls: (entry.images ?? []).map((path) => IMAGE_BASE + path),
    ...(video !== undefined ? { video } : {}),
    ...(pl ? { namePl: pl.name, instructionsPl: pl.instructions } : {}),
  };
}

/** Full adapted catalog, in dataset order. */
export const LIBRARY_EXERCISES: readonly LibraryExercise[] = DATASET.flatMap((entry) => {
  const adapted = toLibraryExercise(entry);
  return adapted ? [adapted] : [];
});

/** Polish text when the app language is pl and a translation exists, otherwise the dataset (English) text. */
export function displayName(exercise: LibraryExercise, language: string): string {
  return language.startsWith('pl') && exercise.namePl ? exercise.namePl : exercise.name;
}

/** Instructions in the app language; mirrors the English step count. */
export function displayInstructions(exercise: LibraryExercise, language: string): string[] {
  return language.startsWith('pl') && exercise.instructionsPl ? exercise.instructionsPl : exercise.instructions;
}

// lowercase + fold diacritics, so typing "ugina" finds "Uginanie…" without exact Polish spelling
const foldName = (name: string) => {
  try {
    // shortcut: older Hermes lacked normalize; plain lowercase still matches ASCII names
    return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  } catch {
    return name.toLowerCase();
  }
};

/** Case- and diacritics-insensitive name search used by the library screen and the workout picker. */
export function searchLibraryExercises(
  query: string,
  bodyPart?: BodyPartId
): readonly LibraryExercise[] {
  const needle = foldName(query.trim());
  return LIBRARY_EXERCISES.filter((e) => {
    if (bodyPart && e.bodyPart !== bodyPart) return false;
    if (!needle) return true;
    return (
      foldName(e.name).includes(needle) ||
      (e.namePl !== undefined && foldName(e.namePl).includes(needle))
    );
  });
}

/** Returns all library exercises, optionally filtered to one body part. */
export function getLibraryExercises(bodyPart?: BodyPartId): readonly LibraryExercise[] {
  return bodyPart ? LIBRARY_EXERCISES.filter((e) => e.bodyPart === bodyPart) : LIBRARY_EXERCISES;
}
