import React from 'react';
import { Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import WorkoutScreen from '@/app/(tabs)/workout';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';
import { resetWeightUnitsState } from '@/lib/storage/unitsStorage';
import { loadWorkoutSessions, resetWorkoutSessions } from '@/lib/storage/workoutsStorage';
import { pushSession } from '@/lib/sync/workoutSync';

function instanceText(node: unknown): string {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(instanceText).join(' ');
  return instanceText((node as { children?: unknown }).children ?? []);
}

// Route params handed to the screen; tests set mockParams then re-render.
let mockParams: { edit?: string } = {};

// The screen's focus hooks are expo-router re-exports: run them immediately
// (no navigation container in the renderer).
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn(), setParams: jest.fn() },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (cb: () => void) => {
    cb();
    return () => {};
  },
}));
jest.mock('@/lib/sync/workoutSync', () => ({ pushSession: jest.fn(async () => false) }));
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [{ uri: 'file:///cache/pick-1.jpg' }],
  })),
}));
// Native File API is unavailable in jest; copy() just hands the uri to the destination.
jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join('/');
    }
    async copy(destination: { uri: string }) {
      destination.uri = this.uri;
    }
  },
  Paths: { document: 'file:///docs' },
}));
jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'pl' }]),
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = require('react');
  return {
    SafeAreaView: ({ children, style }: { children: React.ReactNode; style?: unknown }) =>
      ReactActual.createElement('View', { style }, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.setTimeout(15000);

type Root = renderer.ReactTestRenderer['root'];

const press = async (root: Root, testID: string) => {
  await act(async () => {
    root.findAllByProps({ testID })[0].props.onPress();
  });
};
const type = async (root: Root, testID: string, text: string) => {
  await act(async () => {
    root.findAllByProps({ testID })[0].props.onChangeText(text);
  });
};
const idsWithPrefix = (root: Root, prefix: string) =>
  Array.from(
    new Set(
      root
        .findAll((n) => typeof n.props.testID === 'string' && n.props.testID.startsWith(prefix))
        .map((n) => (n.props.testID as string).slice(prefix.length))
    )
  );
const has = (root: Root, testID: string) => root.findAllByProps({ testID }).length > 0;

const TRANSLATIONS_PL: Record<string, { name: string }> = require('../locales/exercises-pl.json');
const expectedName = (id: string, enName: string) => TRANSLATIONS_PL[id]?.name ?? enName;

describe('WorkoutScreen', () => {
  let tree: renderer.ReactTestRenderer;
  let root: Root;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockParams = {};
    await initI18n();
    await act(async () => {
      await i18n.changeLanguage('pl');
    });
    await resetWorkoutSessions();
    await resetWeightUnitsState();
    await act(async () => {
      tree = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
            <WorkoutScreen />
          </AppThemeProvider>
        </I18nextProvider>
      );
      await Promise.resolve();
    });
    root = tree.root;
    await press(root, 'start-empty-workout-button');
  });

  afterEach(async () => {
    await act(async () => {
      tree.unmount();
    });
  });

  // "Zakończ" opens the naming sheet; the workout is saved when it is confirmed.
  const finish = async (title?: string) => {
    await press(root, 'finish-workout-button');
    if (title !== undefined) await type(root, 'finish-title-input', title);
    await press(root, 'confirm-finish-button');
  };
  const addManualExercise = async (name: string) => {
    await press(root, 'open-add-exercise-button');
    // Custom exercises live in their own sheet behind the plus button.
    await press(root, 'open-custom-exercise-button');
    await type(root, 'exercise-name-input', name);
    await press(root, 'add-exercise-button');
    return idsWithPrefix(root, 'exercise-card-')[0];
  };
  const addSet = async (exerciseId: string, weight?: string, reps?: string) => {
    await press(root, `add-set-button-${exerciseId}`);
    const setIds = idsWithPrefix(root, 'set-weight-input-');
    const setId = setIds[setIds.length - 1];
    if (weight !== undefined) await type(root, `set-weight-input-${setId}`, weight);
    if (reps !== undefined) await type(root, `set-reps-input-${setId}`, reps);
    return setId;
  };

  it('logs a set in lbs, stores kg, saves only ticked sets and returns to the start screen', async () => {
    await press(root, 'open-settings-button');
    await type(root, 'workout-title-input', 'Push A');
    await press(root, 'workout-unit-lbs');
    await press(root, 'close-settings-button');

    const exerciseId = await addManualExercise('Bench Press');
    const setId = await addSet(exerciseId, '220.46', '5');
    const unticked = await addSet(exerciseId, '100', '3'); // never ticked, must not be saved

    await press(root, `set-check-${setId}`);
    expect(unticked).not.toBe(setId);
    expect(instanceText(root.findAllByProps({ testID: 'workout-sets-count' })[0]).trim()).toBe('1');

    await finish();

    expect(has(root, 'workout-saved-banner')).toBe(true);
    const saved = await loadWorkoutSessions();
    expect(saved).toHaveLength(1);
    expect(saved[0].title).toBe('Push A');
    expect(saved[0].exercises[0].restSeconds).toBe(0);
    expect(saved[0].exercises[0].sets).toHaveLength(1);
    expect(saved[0].exercises[0].sets[0].weightKg).toBeCloseTo(100, 1);
    expect(saved[0].exercises[0].sets[0].reps).toBe(5);
    expect(saved[0].exercises[0].sets[0].completed).toBe(true);
  });

  it('rejects ticking a set with invalid values and does not save a workout without ticked sets', async () => {
    const exerciseId = await addManualExercise('Squat');
    const setId = await addSet(exerciseId, '100', '0');

    await press(root, `set-check-${setId}`);
    expect(has(root, 'workout-error-text')).toBe(true);
    expect(root.findAllByProps({ testID: `set-check-${setId}` })[0].props.accessibilityState.checked).toBe(false);

    await press(root, 'finish-workout-button');
    expect(await loadWorkoutSessions()).toHaveLength(0);
  });

  it('asks for a workout name on finish, prefilled from settings, and saves the typed name', async () => {
    await press(root, 'open-settings-button');
    await type(root, 'workout-title-input', 'Push A');
    await press(root, 'close-settings-button');
    const exerciseId = await addManualExercise('Bench');
    await press(root, `set-check-${await addSet(exerciseId, '60', '5')}`);

    await press(root, 'finish-workout-button');
    expect(root.findAllByProps({ testID: 'finish-title-input' })[0].props.value).toBe('Push A');
    expect(await loadWorkoutSessions()).toHaveLength(0); // nothing saved until confirmed

    await type(root, 'finish-title-input', 'Chest day');
    await press(root, 'confirm-finish-button');
    const [saved] = await loadWorkoutSessions();
    expect(saved.title).toBe('Chest day');
  });

  it('saves a workout note typed in the finish sheet and clears it for the next workout', async () => {
    const exerciseId = await addManualExercise('Bench');
    await press(root, `set-check-${await addSet(exerciseId, '60', '5')}`);

    await press(root, 'finish-workout-button');
    await type(root, 'finish-note-input', 'Great session');
    await press(root, 'confirm-finish-button');
    const [saved] = await loadWorkoutSessions();
    expect(saved.note).toBe('Great session');

    // next workout starts with an empty note field, not the previous one
    await press(root, 'start-empty-workout-button');
    await press(root, `set-check-${await addSet(await addManualExercise('Row'), '60', '5')}`);
    await press(root, 'finish-workout-button');
    expect(root.findAllByProps({ testID: 'finish-note-input' })[0].props.value).toBe('');
  });

  it('adds a library exercise with rest off and shows it on the live silhouette', async () => {
    await press(root, 'open-add-exercise-button');
    await type(root, 'picker-search-input', 'barbell squat');
    await press(root, 'picker-exercise-Barbell_Squat');

    expect(has(root, 'exercise-name-input')).toBe(false); // dialog closed after the pick
    const fillOf = (id: string) => root.findAllByProps({ testID: id })[0].props.fill;
    expect(fillOf('body-front-legs')).not.toBe(fillOf('body-front-chest')); // legs lit, chest neutral

    const exerciseId = idsWithPrefix(root, 'exercise-card-')[0];
    const cardText = root
      .findAllByProps({ testID: `exercise-card-${exerciseId}` })[0]
      .findAllByType(Text)
      .map((n) => instanceText(n.children))
      .join(' ');
    expect(cardText).toContain(expectedName('Barbell_Squat', 'Barbell Squat'));
    expect(cardText).toContain('--');
  });

  it('narrows the exercise picker with the name search', async () => {
    await press(root, 'open-add-exercise-button');
    await type(root, 'picker-search-input', 'pushups');
    expect(has(root, 'picker-exercise-Pushups')).toBe(true);

    await type(root, 'picker-search-input', 'romanian deadlift');
    expect(has(root, 'picker-exercise-Romanian_Deadlift')).toBe(true);
    expect(has(root, 'picker-exercise-Pushups')).toBe(false);

    await press(root, 'picker-exercise-Romanian_Deadlift');
    const exerciseId = idsWithPrefix(root, 'exercise-card-')[0];
    const cardText = root
      .findAllByProps({ testID: `exercise-card-${exerciseId}` })[0]
      .findAllByType(Text)
      .map((n) => instanceText(n.children))
      .join(' ');
    expect(cardText).toContain(expectedName('Romanian_Deadlift', 'Romanian Deadlift'));
  });

  it('gives one light haptic on tick and none on un-tick or invalid tick', async () => {
    const exerciseId = await addManualExercise('Row');
    const invalid = await addSet(exerciseId, '50', '0');
    await press(root, `set-check-${invalid}`);
    expect(Haptics.impactAsync).not.toHaveBeenCalled();

    const setId = await addSet(exerciseId, '50', '8');
    await press(root, `set-check-${setId}`);
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith('light');

    await press(root, `set-check-${setId}`); // un-tick
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  });

  it('stores optional rpe, rejects invalid rpe and saves the exercise note', async () => {
    const exerciseId = await addManualExercise('Curl');
    await type(root, `exercise-note-${exerciseId}`, 'seat 3');

    const bad = await addSet(exerciseId, '20', '10');
    await type(root, `set-rpe-input-${bad}`, '11');
    await press(root, `set-check-${bad}`);
    expect(has(root, 'workout-error-text')).toBe(true);
    expect(root.findAllByProps({ testID: `set-check-${bad}` })[0].props.accessibilityState.checked).toBe(false);
    await type(root, `set-rpe-input-${bad}`, '8,5');
    await press(root, `set-check-${bad}`);

    const plain = await addSet(exerciseId, '20', '10'); // rpe is not copied to the new row
    expect(root.findAllByProps({ testID: `set-rpe-input-${plain}` })[0].props.value).toBe('');
    await press(root, `set-check-${plain}`);

    await finish();
    const [saved] = await loadWorkoutSessions();
    expect(saved.exercises[0].note).toBe('seat 3');
    expect(saved.exercises[0].sets.map((x) => x.rpe)).toEqual([8.5, undefined]);
  });

  it('shows previous values as placeholders, lets typing override them and accepts an untouched set', async () => {
    const first = await addManualExercise('Dips');
    const set = await addSet(first, '60', '8');
    const input = (id: string, kind: 'weight' | 'reps') => root.findAllByProps({ testID: `set-${kind}-input-${id}` })[0];
    expect(input(set, 'weight').props.placeholder).toBeUndefined();
    await press(root, `set-check-${set}`);
    await finish();

    await press(root, 'start-empty-workout-button');
    const again = await addManualExercise('dips');
    const next = await addSet(again);
    expect(input(next, 'weight').props.placeholder).toBe('60');
    expect(input(next, 'reps').props.placeholder).toBe('8');
    expect(input(next, 'weight').props.value).toBe('');

    const typed = await addSet(again, '62.5');
    await press(root, `set-check-${typed}`); // reps untouched -> falls back to nothing: invalid, no previous 2nd set
    expect(has(root, 'workout-error-text')).toBe(true);

    await press(root, `set-check-${next}`); // untouched set uses the placeholder values
    expect(root.findAllByProps({ testID: `set-check-${next}` })[0].props.accessibilityState.checked).toBe(true);
    expect(input(next, 'weight').props.value).toBe('60');
  });

  it('prefills a new set with the previous set values', async () => {
    const exerciseId = await addManualExercise('Row');
    await addSet(exerciseId, '60', '7');
    const second = await addSet(exerciseId);

    expect(root.findAllByProps({ testID: `set-weight-input-${second}` })[0].props.value).toBe('60');
    expect(root.findAllByProps({ testID: `set-reps-input-${second}` })[0].props.value).toBe('7');
  });

  it('starts the rest timer on tick, restarts on the next tick and stops on un-tick', async () => {
    const exerciseId = await addManualExercise('Press');
    const first = await addSet(exerciseId, '50', '7');

    // Rest is off by default: ticking only marks the set.
    await press(root, `set-check-${first}`);
    expect(has(root, 'rest-timer-bar')).toBe(false);
    await press(root, `set-check-${first}`); // un-tick

    await press(root, `rest-button-${exerciseId}`);
    await press(root, 'rest-option-90');

    await press(root, `set-check-${first}`);
    expect(has(root, 'rest-timer-bar')).toBe(true);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenLastCalledWith(
      expect.objectContaining({ trigger: expect.objectContaining({ seconds: 90 }) })
    );

    const second = await addSet(exerciseId);
    await press(root, `set-check-${second}`);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalled();

    await press(root, `set-check-${first}`); // un-tick a set that did not own the timer
    expect(has(root, 'rest-timer-bar')).toBe(true);
    await press(root, `set-check-${second}`); // un-tick the owner
    expect(has(root, 'rest-timer-bar')).toBe(false);
  });

  it('stops the timer when rest is switched off or skipped', async () => {
    const exerciseId = await addManualExercise('Curl');
    const setId = await addSet(exerciseId, '20', '10');
    await press(root, `rest-button-${exerciseId}`);
    await press(root, 'rest-option-30');
    await press(root, `set-check-${setId}`);
    expect(has(root, 'rest-timer-bar')).toBe(true);

    await press(root, 'rest-timer-skip');
    expect(has(root, 'rest-timer-bar')).toBe(false);

    await press(root, `set-check-${setId}`); // un-tick
    await press(root, `set-check-${setId}`); // tick again, timer runs
    expect(has(root, 'rest-timer-bar')).toBe(true);
    await press(root, `rest-button-${exerciseId}`);
    await press(root, 'rest-option-0');
    expect(has(root, 'rest-timer-bar')).toBe(false);
  });

  it('filters the picker via the hamburger drawer and adds a custom exercise from its own sheet', async () => {
    await press(root, 'open-add-exercise-button');
    await type(root, 'picker-search-input', 'squat');

    // Hamburger drawer: picking a body part closes it and filters the list.
    await press(root, 'picker-filter-menu');
    await press(root, 'picker-filter-legs');
    expect(has(root, 'picker-filter-legs')).toBe(false); // drawer closed
    expect(has(root, 'picker-exercise-Barbell_Squat')).toBe(true);

    await press(root, 'picker-filter-menu');
    await press(root, 'picker-filter-arms');
    expect(has(root, 'picker-exercise-Barbell_Squat')).toBe(false); // not arms

    // Custom exercise: plus opens its own sheet; data filled there.
    await press(root, 'open-custom-exercise-button');
    await type(root, 'exercise-name-input', 'My Curl');
    await press(root, 'custom-body-part-arms');
    await press(root, 'add-exercise-button');

    expect(has(root, 'exercise-name-input')).toBe(false); // sheet closed
    expect(idsWithPrefix(root, 'exercise-card-')).toHaveLength(1);
    const cardText = root
      .findAllByProps({ testID: `exercise-card-${idsWithPrefix(root, 'exercise-card-')[0]}` })[0]
      .findAllByType(Text)
      .map((n) => instanceText(n.children))
      .join(' ');
    expect(cardText).toContain('My Curl');
  });

  it('reorders and removes exercises from the themed exercise menu', async () => {
    await addManualExercise('Alpha');
    await addManualExercise('Beta');
    const order = () => idsWithPrefix(root, 'exercise-card-');
    const [first, second] = order();

    // Last item cannot move down: [W górę, Usuń, Anuluj]
    await press(root, `exercise-menu-${second}`);
    expect(has(root, 'themed-alert-button-0')).toBe(true);
    await press(root, 'themed-alert-button-0'); // W górę
    expect(order()).toEqual([second, first]);

    // First item cannot move up: [W dół, Usuń, Anuluj]
    await press(root, `exercise-menu-${second}`);
    await press(root, 'themed-alert-button-1'); // Usuń (destructive)
    expect(order()).toEqual([first]);
  });

  it('sets rest for every exercise from the clock button and stops a running timer when off', async () => {
    const a = await addManualExercise('Alpha');
    await addManualExercise('Beta');
    await press(root, 'rest-all-button');
    await press(root, 'rest-option-90');
    const restTexts = () =>
      idsWithPrefix(root, 'rest-button-').map((id) => root.findAllByProps({ testID: `rest-button-${id}` })[0].findAllByType(Text).map((n) => instanceText(n.children)).join(' '));
    expect(restTexts().every((t) => t.includes('1:30'))).toBe(true);

    const setId = await addSet(a, '40', '5');
    await press(root, `set-check-${setId}`);
    expect(has(root, 'rest-timer-bar')).toBe(true);
    await press(root, 'rest-all-button');
    await press(root, 'rest-option-0');
    expect(has(root, 'rest-timer-bar')).toBe(false);
  });

  it('collapses to the dashboard without losing the workout', async () => {
    await addManualExercise('Alpha');
    await press(root, 'collapse-workout-button');
    expect(router.navigate).toHaveBeenCalledWith('/');
    expect(idsWithPrefix(root, 'exercise-card-')).toHaveLength(1);
  });

  it('pushes the finished session in the background after save', async () => {
    const exerciseId = await addManualExercise('Bench Press');
    await press(root, `set-check-${await addSet(exerciseId, '60', '5')}`);

    await finish('Push');
    expect(pushSession).toHaveBeenCalledTimes(1);
    const pushed = (pushSession as jest.Mock).mock.calls[0][0] as {
      title: string;
      exercises: Array<{ sets: Array<{ weightKg: number; reps: number }> }>;
    };
    expect(pushed.title).toBe('Push');
    expect(pushed.exercises[0].sets[0].weightKg).toBe(60);
    expect(pushed.exercises[0].sets[0].reps).toBe(5);
  });

  it('reopens a finished session from History for editing under the same id', async () => {
    // A library exercise name so the assigned image resolves as the thumbnail.
    const exerciseId = await addManualExercise('Barbell Squat');
    await press(root, `set-check-${await addSet(exerciseId, '60', '8')}`);
    await finish('Day A');
    const [saved] = await loadWorkoutSessions();

    // History navigates here with ?edit=<id>; the param reaches this tab no
    // matter whether the screen stayed mounted or was remounted on the way.
    mockParams = { edit: saved.id };
    await act(async () => {
      tree.update(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
            <WorkoutScreen />
          </AppThemeProvider>
        </I18nextProvider>
      );
      for (let i = 0; i < 10; i++) {
        await Promise.resolve(); // storage reads resolve in microtasks
      }
    });
    expect(router.setParams).toHaveBeenCalledWith({ edit: undefined });

    expect(has(root, 'start-empty-workout-button')).toBe(false);
    expect(has(root, `exercise-card-${saved.exercises[0].id}`)).toBe(true);
    // The completed set's values come back in the row inputs.
    const set = saved.exercises[0].sets[0];
    expect(root.findAllByProps({ testID: `set-weight-input-${set.id}` })[0].props.value).toBe('60');
    expect(root.findAllByProps({ testID: `set-reps-input-${set.id}` })[0].props.value).toBe('8');
    expect(root.findAllByProps({ testID: `set-check-${set.id}` })[0].props.accessibilityState.checked).toBe(true);
    // The library image assigned to this exercise shows as its thumbnail again.
    expect(has(root, `exercise-thumb-${saved.exercises[0].id}`)).toBe(true);

    await finish('Day A v2');
    const sessions = await loadWorkoutSessions();
    expect(sessions).toHaveLength(1); // overwritten, not duplicated
    expect(sessions[0].title).toBe('Day A v2');
  });

  it('discards the workout after confirmation in the themed alert', async () => {
    await addManualExercise('Dips');

    await press(root, 'discard-workout-button');
    await press(root, 'themed-alert-button-0'); // Odrzuć (destructive)

    expect(has(root, 'start-empty-workout-button')).toBe(true);
    expect(await loadWorkoutSessions()).toHaveLength(0);
  });

  it('attaches a photo in the finish sheet and saves it with the session', async () => {
    const exerciseId = await addManualExercise('Bench');
    await press(root, `set-check-${await addSet(exerciseId, '60', '5')}`);

    await press(root, 'finish-workout-button');
    expect(has(root, 'finish-photo-button')).toBe(true);
    await press(root, 'finish-photo-button');
    await press(root, 'themed-alert-button-1'); // Wybierz z galerii
    expect(has(root, 'finish-photo-thumb')).toBe(true);

    await press(root, 'confirm-finish-button');
    const [saved] = await loadWorkoutSessions();
    expect(saved.photoUrl).toBe('file:///cache/pick-1.jpg'); // copied to app storage
  });

  it('creates a workout plan, starts a session from it, and deletes it', async () => {
    // beforeEach starts an empty workout; return to the idle screen to manage plans.
    await press(root, 'discard-workout-button');
    await press(root, 'themed-alert-button-0');

    await press(root, 'new-plan-button');
    await press(root, 'save-plan-button');
    expect(has(root, 'plan-error-text')).toBe(true);

    await type(root, 'plan-title-input', 'Push A');
    await type(root, 'plan-group-input', 'PPL');
    await press(root, 'plan-add-exercise-button');
    const firstPickerExercise = root.findAll(
      (n) => typeof n.props.testID === 'string' && n.props.testID.startsWith('picker-exercise-')
    )[0];
    expect(firstPickerExercise).toBeDefined();
    await press(root, firstPickerExercise.props.testID as string);
    await press(root, 'save-plan-button');

    expect(has(root, 'plan-group-PPL')).toBe(true);
    const card = root.findAll((n) => typeof n.props.testID === 'string' && n.props.testID.startsWith('plan-card-'))[0];
    expect(card).toBeDefined();
    const planId = (card.props.testID as string).replace('plan-card-', '');

    await press(root, `start-plan-${planId}`);
    expect(has(root, 'start-empty-workout-button')).toBe(false);
    expect(idsWithPrefix(root, 'exercise-card-')).toHaveLength(1);

    await press(root, 'discard-workout-button');
    await press(root, 'themed-alert-button-0');

    // Menu order for a grouped plan: Change group (0), Remove from group (1), Delete (2), Cancel (3).
    await press(root, `plan-menu-${planId}`);
    await press(root, 'themed-alert-button-1');
    expect(has(root, 'plan-group-PPL')).toBe(false);

    await press(root, `plan-menu-${planId}`);
    await press(root, 'themed-alert-button-1');
    expect(has(root, `plan-card-${planId}`)).toBe(false);
  });
});
