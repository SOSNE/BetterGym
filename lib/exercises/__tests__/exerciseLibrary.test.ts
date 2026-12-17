import type { ExercisePl, FreeExerciseDbEntry } from '@/types/exercise';
import { BODY_PART_IDS } from '@/types/workout';

import { LIBRARY_EXERCISES, displayName, getLibraryExercises, searchLibraryExercises } from '../exerciseLibrary';

// The exact file the app bundles — verifies require() works and the dataset is intact.
const DATASET: readonly FreeExerciseDbEntry[] = require('../../../assets/data/exercises.json');
const TRANSLATIONS_PL: Record<string, ExercisePl> = require('../../../locales/exercises-pl.json');

const byName = (name: string) => LIBRARY_EXERCISES.find((e) => e.name === name);

describe('free-exercise-db dataset', () => {
  it('loads through require() with at least 800 entries and required fields', () => {
    expect(DATASET.length).toBeGreaterThanOrEqual(800);
    for (const entry of DATASET) {
      expect(typeof entry.name).toBe('string');
      expect(entry.name.length).toBeGreaterThan(0);
      expect(entry.primaryMuscles.length).toBeGreaterThan(0);
      expect(Array.isArray(entry.instructions)).toBe(true);
    }
  });
});

describe('Polish translations', () => {
  it('keys every translation to a dataset id with one instruction step per English step', () => {
    const byId = new Map(DATASET.map((entry) => [entry.id, entry]));
    for (const [id, pl] of Object.entries(TRANSLATIONS_PL)) {
      const entry = byId.get(id);
      expect(entry).toBeDefined();
      expect(pl.name.trim().length).toBeGreaterThan(0);
      expect(pl.instructions).toHaveLength(entry!.instructions.length);
      pl.instructions.forEach((step, index) => {
        // a step may be empty only if the dataset step is empty
        expect(step.trim().length > 0 || entry!.instructions[index].trim() === '').toBe(true);
      });
    }
  });

  it('shows the Polish name for pl and falls back to English for en or untranslated ids', () => {
    const translated = LIBRARY_EXERCISES.find((e) => e.namePl !== undefined);
    if (translated) {
      expect(displayName(translated, 'pl')).toBe(translated.namePl);
      expect(displayName(translated, 'en')).toBe(translated.name);
    }
    const untranslated = LIBRARY_EXERCISES.find((e) => e.namePl === undefined);
    if (untranslated) {
      expect(displayName(untranslated, 'pl')).toBe(untranslated.name);
    }
  });
});

describe('exerciseLibrary adapter', () => {
  it('covers every body part with at least one exercise', () => {
    for (const id of BODY_PART_IDS) {
      expect(getLibraryExercises(id).length).toBeGreaterThan(0);
    }
    expect(getLibraryExercises()).toHaveLength(LIBRARY_EXERCISES.length);
  });

  it('maps neck to core and keeps all entries on valid body parts with unique ids', () => {
    const ids = new Set(LIBRARY_EXERCISES.map((e) => e.id));
    expect(ids.size).toBe(LIBRARY_EXERCISES.length);
    for (const exercise of LIBRARY_EXERCISES) {
      expect(BODY_PART_IDS).toContain(exercise.bodyPart);
      expect(exercise.defaultRestSeconds).toBeGreaterThan(0);
      expect(Array.isArray(exercise.instructions)).toBe(true); // some dataset entries have none
    }
    const neck = DATASET.filter((e) => e.primaryMuscles[0] === 'neck');
    expect(neck.length).toBeGreaterThan(0);
    for (const entry of neck) {
      expect(byName(entry.name)?.bodyPart).toBe('core');
    }
  });

  it('adapts names, images and rest seconds from the dataset', () => {
    const squat = byName('Barbell Squat');
    expect(squat).toBeDefined();
    expect(squat?.bodyPart).toBe('legs');
    expect(squat?.defaultRestSeconds).toBe(120); // category "strength"
    expect(squat?.imageUrls.length).toBe(2);
    expect(squat?.imageUrls[0]).toMatch(
      /^https:\/\/(raw\.githubusercontent\.com\/yuhonas\/free-exercise-db\/main\/exercises\/|[^\s]+\/storage\/v1\/object\/public\/exercise-images\/).+\.jpg$/
    );

    const stretch = LIBRARY_EXERCISES.find((e) =>
      DATASET.some((d) => d.name === e.name && d.category === 'stretching')
    );
    expect(stretch?.defaultRestSeconds).toBe(30);

    const cardio = LIBRARY_EXERCISES.find((e) =>
      DATASET.some((d) => d.name === e.name && d.category === 'cardio')
    );
    expect(cardio?.defaultRestSeconds).toBe(60);
  });

  it('serves images from own Storage when the env Supabase URL is set', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
    jest.resetModules();
    const { LIBRARY_EXERCISES: withUrl } = require('../exerciseLibrary');
    expect(withUrl[0].imageUrls[0]).toMatch(
      /^https:\/\/example\.supabase\.co\/storage\/v1\/object\/public\/exercise-images\/.+\.jpg$/
    );
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    jest.resetModules();
  });

  it('keeps local demo videos only for matching names, plural included', () => {
    expect(byName('Pushups')?.video).toBeDefined(); // matches assets/videos/push-up.mp4
    expect(byName('Plank')?.video).toBeDefined();
    expect(byName('Barbell Squat')?.video).toBeUndefined(); // no local squat video
  });

  it('searches by name case-insensitively and combines with the body part filter', () => {
    const bench = searchLibraryExercises('BENCH');
    expect(bench.length).toBeGreaterThan(0);
    expect(bench.every((e) => e.name.toLowerCase().includes('bench'))).toBe(true);

    const legPress = searchLibraryExercises('leg press', 'legs');
    expect(legPress.map((e) => e.name)).toContain('Leg Press');
    expect(legPress.every((e) => e.bodyPart === 'legs')).toBe(true);
    expect(searchLibraryExercises('zzzz-no-such-exercise')).toHaveLength(0);
  });

  it('ignores Polish diacritics and case while searching', () => {
    expect(searchLibraryExercises('BENCH').length).toBeGreaterThan(0);
    const uginanie = searchLibraryExercises('Uginanie sztangi');
    expect(uginanie.length).toBeGreaterThan(0); // matches the pl translation via folding
    expect(searchLibraryExercises('przysiad ze sztanga').map((e) => e.name)).toContain('Barbell Squat');
  });
});
