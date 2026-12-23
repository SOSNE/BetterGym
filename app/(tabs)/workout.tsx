import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { BodySilhouette, type BodyCounts } from '@/components/BodySilhouette';
import { PressableScale } from '@/components/PressableScale';
import { SearchInput } from '@/components/SearchInput';
import { Image } from 'expo-image';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { RestTimerBar } from '@/components/RestTimerBar';
import { ThemedAlert, type ThemedAlertButton } from '@/components/ThemedAlert';
import { ThemedText } from '@/components/ThemedText';
import { useActiveWorkout } from '@/contexts/ActiveWorkoutContext';
import { useTheme } from '@/contexts/ThemeContext';
import { displayName, LIBRARY_EXERCISES, searchLibraryExercises } from '@/lib/exercises/exerciseLibrary';
import { cancelRestNotification, scheduleRestNotification } from '@/lib/timer/restNotifications';
import { pushSession } from '@/lib/sync/workoutSync';
import {
  adjustRestTimer,
  formatClock,
  REST_OPTIONS_SECONDS,
  remainingSeconds,
  startRestTimer,
  stopForExercise,
  stopForSet,
  type RestTimer,
} from '@/lib/timer/restTimer';
import type { LibraryExercise } from '@/types/exercise';
import { deletePlan, loadPlans, savePlan } from '@/lib/storage/plansStorage';
import { loadWeightUnitsState, setSelectedWeightUnit } from '@/lib/storage/unitsStorage';
import { loadWorkoutSessions, makeId, saveWorkoutSession } from '@/lib/storage/workoutsStorage';
import { getPreviousSet, getPreviousSetsByExercise, parseRpe } from '@/lib/workouts/previousSets';
import {
  calculateSessionVolumeKg,
  findWeightUnit,
  formatWeightValue,
  fromKg,
  getAllWeightUnits,
  toKg,
} from '@/lib/units/weightUnits';
import type {
  BodyPartId,
  WeightUnit,
  WeightUnitsState,
  WorkoutExercise,
  WorkoutPlan,
  WorkoutPlanExercise,
  WorkoutSession,
} from '@/types/workout';
import { BODY_PART_IDS } from '@/types/workout';

function getUnitLabel(unit: WeightUnit, t: (key: string) => string): string {
  if (unit.isPreset) {
    return t(`settings.unitPresets.${unit.id}`);
  }
  return unit.name;
}

type SetDraft = { weight: string; reps: string; rpe: string };
const EMPTY_DRAFT: SetDraft = { weight: '', reps: '', rpe: '' };

// Module-level so the component stays pure (Date.now/Math.random are impure).
const clockNow = () => Date.now();

function ModalHeader({
  title,
  closeTestID,
  onClose,
}: {
  title: string;
  closeTestID: string;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.pickerHeader}>
      <ThemedText type="defaultSemiBold">{title}</ThemedText>
      <PressableScale
        testID={closeTestID}
        accessibilityRole="button"
        accessibilityLabel={t('workout.closeButton')}
        onPress={onClose}
        style={[styles.pickerCloseButton, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
        <Ionicons name="close" size={22} color={colors.text} />
      </PressableScale>
    </View>
  );
}

function BodyPartGraph({ exercises }: { exercises: WorkoutExercise[] }) {
  const counts: BodyCounts = {};
  exercises.forEach((e) => {
    counts[e.bodyPart] = (counts[e.bodyPart] ?? 0) + 1;
  });
  return (
    <View testID="body-part-graph" style={styles.silhouette}>
      <BodySilhouette testID="body-silhouette" counts={counts} height={72} />
    </View>
  );
}

/**
 * Own 1 Hz interval: only this stat re-renders every second, not every
 * exercise card and set row on the screen.
 */
function SessionDuration({ startedAtMs, label }: { startedAtMs: number; label: string }) {
  const { colors } = useTheme();
  const [nowMs, setNowMs] = useState(clockNow());
  useEffect(() => {
    const id = setInterval(() => setNowMs(clockNow()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <View style={styles.stat}>
      <ThemedText style={[styles.label, { color: colors.secondaryText }]}>{label}</ThemedText>
      <ThemedText testID="workout-duration" type="defaultSemiBold" style={{ fontVariant: ['tabular-nums'] }}>
        {formatClock((nowMs - startedAtMs) / 1000)}
      </ThemedText>
    </View>
  );
}

export default function WorkoutScreen() {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();

  const [sessionTitle, setSessionTitle] = useState('');
  const [finishVisible, setFinishVisible] = useState(false);
  // Library image per exercise id, shown as its thumbnail while the workout is active.
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [finishTitle, setFinishTitle] = useState('');
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [exerciseName, setExerciseName] = useState('');
  // Raw text of each set row's inputs (in the active unit), keyed by set id.
  const [setDrafts, setSetDrafts] = useState<Record<string, SetDraft>>({});
  // Finished sessions, used for the "previous" column.
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [unitsState, setUnitsState] = useState<WeightUnitsState>({
    selectedUnitId: 'kg',
    customUnits: [],
  });
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [logging, setLogging] = useState(false);
  const { setWorkout } = useActiveWorkout();
  const [startedAtMs, setStartedAtMs] = useState(0);
  // Set while a finished session from History is open for editing; its id is
  // reused on save so the record is overwritten instead of duplicated.
  const [editSessionId, setEditSessionId] = useState<string | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  // The picker serves two masters: 'workout' adds to the active session,
  // 'plan' adds to the plan being built.
  const [pickerMode, setPickerMode] = useState<'workout' | 'plan'>('workout');
  const [pickerFilter, setPickerFilter] = useState<BodyPartId | 'all'>('all');
  const [pickerQuery, setPickerQuery] = useState('');
  // Saved reusable plans, shown on the idle screen.
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  // Plan builder sheet state.
  const [planVisible, setPlanVisible] = useState(false);
  const [planTitle, setPlanTitle] = useState('');
  const [planGroup, setPlanGroup] = useState('');
  const [planExercises, setPlanExercises] = useState<WorkoutPlanExercise[]>([]);
  const [planErrorKey, setPlanErrorKey] = useState<string | null>(null);
  // Sheet for moving an existing saved plan into another group (or clearing it).
  const [planToGroup, setPlanToGroup] = useState<WorkoutPlan | null>(null);
  const [moveGroupText, setMoveGroupText] = useState('');
  // Description written in the finish sheet (Hevy-like workout note).
  const [finishNote, setFinishNote] = useState('');
  // Photo attached in the finish sheet: a `file://` URI copied to app storage.
  const [finishPhoto, setFinishPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);
  // ThemedAlert sheet config (exercise menu, discard confirm, photo picker).
  const [menu, setMenu] = useState<{ title: string; message?: string; buttons: ThemedAlertButton[] } | null>(null);
  // Hamburger drawer with the body-part filter for the library picker.
  const [filterMenuVisible, setFilterMenuVisible] = useState(false);
  // Separate sheet for adding a custom exercise (name + body part).
  const [customExerciseVisible, setCustomExerciseVisible] = useState(false);
  const [customBodyPart, setCustomBodyPart] = useState<BodyPartId>('chest');
  const [restPickerFor, setRestPickerFor] = useState<string | null>(null);
  const [timer, setTimer] = useState<RestTimer | null>(null);
  const notificationId = useRef<string | null>(null);
  const timerToken = useRef(0);

  useEffect(() => {
    let active = true;
    loadWeightUnitsState().then((loaded) => {
      if (active) {
        setUnitsState(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadWorkoutSessions(), loadPlans()]).then(([sessions, savedPlans]) => {
      if (active) {
        setHistory(sessions);
        setPlans(savedPlans);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setWorkout({ active: logging, title: sessionTitle });
  }, [logging, sessionTitle, setWorkout]);

  // Reopens a finished History session for editing. The id arrives as a route
  // param (?edit=<id>), so it survives tab switches, remounts and stack
  // reordering — unlike in-memory state, it cannot be consumed and lost by a
  // screen instance the user never sees. An edit requested during an active
  // workout opens right after that workout ends (the param stays until then).
  const { edit: editSessionParam } = useLocalSearchParams<{ edit?: string }>();
  useEffect(() => {
    if (!editSessionParam || logging) return;
    let cancelled = false;
    void Promise.all([loadWorkoutSessions(), loadWeightUnitsState()]).then(
      ([sessions, units]) => {
        if (cancelled) return;
        // Consumed: clearing the param stops the edit reopening on a later visit.
        router.setParams({ edit: undefined });
        const session = sessions.find((s) => s.id === editSessionParam);
        if (!session) return;
        const unit = findWeightUnit(units.selectedUnitId, units.customUnits);
        const drafts: Record<string, SetDraft> = {};
        const nextThumbs: Record<string, string> = {};
        for (const exercise of session.exercises) {
          // The library image assigned to this exercise becomes its thumbnail again.
          const library = LIBRARY_EXERCISES.find((e) => e.name === exercise.name);
          if (library?.imageUrls[0]) nextThumbs[exercise.id] = library.imageUrls[0];
          for (const set of exercise.sets) {
            drafts[set.id] = {
              weight: formatWeightValue(fromKg(set.weightKg, unit)),
              reps: String(set.reps),
              rpe: set.rpe !== undefined ? String(set.rpe) : '',
            };
          }
        }
        setStartedAtMs(Date.parse(session.startedAt));
        setSessionTitle(session.title);
        setFinishNote(session.note ?? '');
        setFinishPhoto(session.photoUrl ?? null);
        setExercises(session.exercises);
        setThumbs(nextThumbs);
        setSetDrafts(drafts);
        setEditSessionId(session.id);
        setLogging(true);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [editSessionParam, logging]);

  const allUnits = useMemo(
    () => getAllWeightUnits(unitsState.customUnits),
    [unitsState.customUnits]
  );
  const activeUnit = useMemo(
    () => findWeightUnit(unitsState.selectedUnitId, unitsState.customUnits),
    [unitsState.selectedUnitId, unitsState.customUnits]
  );
  const activeUnitLabel = getUnitLabel(activeUnit, t);

  // Only sets the user ticked count towards the stats.
  const completedExercises = useMemo(
    () => exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.completed) })),
    [exercises]
  );
  const totalVolumeKg = useMemo(
    () => calculateSessionVolumeKg({ exercises: completedExercises }),
    [completedExercises]
  );
  const formattedVolume = formatWeightValue(fromKg(totalVolumeKg, activeUnit));
  const completedSetCount = completedExercises.reduce((sum, e) => sum + e.sets.length, 0);
  // One history scan per exercise name per render pass, shared by all its set rows.
  const previousSets = useMemo(() => getPreviousSetsByExercise(history), [history]);

  const stopRest = useCallback(() => {
    timerToken.current += 1;
    const id = notificationId.current;
    notificationId.current = null;
    setTimer(null);
    void cancelRestNotification(id);
  }, []);

  const scheduleRest = (seconds: number) => {
    const token = (timerToken.current += 1);
    void cancelRestNotification(notificationId.current);
    notificationId.current = null;
    void scheduleRestNotification(seconds, {
      title: t('workout.notificationTitle'),
      body: t('workout.notificationBody'),
      channelName: t('workout.notificationChannel'),
    }).then((id) => {
      if (token === timerToken.current) {
        notificationId.current = id;
      } else {
        void cancelRestNotification(id); // timer was replaced or stopped while scheduling
      }
    });
  };

  const handleRestFinished = useCallback(() => {
    setTimer(null);
    notificationId.current = null; // the notification already fired
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const handleAdjustRest = (deltaSeconds: number) => {
    if (!timer) return;
    const next = adjustRestTimer(timer, deltaSeconds, clockNow());
    if (!next) {
      stopRest();
      return;
    }
    setTimer(next);
    scheduleRest(remainingSeconds(next, clockNow()));
  };

  const startWorkout = () => {
    const now = clockNow();
    setStartedAtMs(now);
    setLogging(true);
  };

  const resetWorkout = () => {
    stopRest();
    setExercises([]);
    setThumbs({});
    setSetDrafts({});
    setErrorKey(null);
    setLogging(false);
    setEditSessionId(null);
    setFinishNote('');
    setFinishPhoto(null);
  };

  const openNewPlan = () => {
    setPlanTitle('');
    setPlanGroup('');
    setPlanExercises([]);
    setPlanErrorKey(null);
    setPlanVisible(true);
  };

  const existingPlanGroups = useMemo(
    () =>
      Array.from(
        new Set(plans.map((p) => p.group?.trim()).filter((g): g is string => Boolean(g)))
      ).sort((a, b) => a.localeCompare(b)),
    [plans]
  );

  const groupedPlans = useMemo(() => {
    const sections = new Map<string, WorkoutPlan[]>();
    for (const plan of plans) {
      const key = plan.group?.trim() ?? '';
      const list = sections.get(key) ?? [];
      list.push(plan);
      sections.set(key, list);
    }
    const named = existingPlanGroups
      .filter((name) => sections.has(name))
      .map((name) => ({ key: name, name, items: sections.get(name)! }));
    const ungrouped = sections.get('');
    if (ungrouped && ungrouped.length > 0) {
      named.push({ key: '__ungrouped__', name: '', items: ungrouped });
    }
    return named;
  }, [plans, existingPlanGroups]);

  const handleSavePlanGroup = async (nextGroupRaw: string) => {
    if (!planToGroup) return;
    const trimmed = nextGroupRaw.trim().slice(0, 40);
    const updated: WorkoutPlan = {
      ...planToGroup,
      ...(trimmed ? { group: trimmed } : {}),
    };
    if (!trimmed) {
      delete updated.group;
    }
    const next = await savePlan(updated);
    setPlans(next);
    setPlanToGroup(null);
  };

  const openPicker = (mode: 'workout' | 'plan') => {
    setPickerMode(mode);
    if (mode === 'plan') setPlanVisible(false);
    setPickerVisible(true);
  };

  const closePicker = () => {
    setPickerVisible(false);
    if (pickerMode === 'plan') setPlanVisible(true);
  };

  const handleSavePlan = async () => {
    const trimmed = planTitle.trim();
    if (!trimmed) {
      setPlanErrorKey('workout.planTitleRequired');
      return;
    }
    if (planExercises.length === 0) {
      setPlanErrorKey('workout.planEmptyExercisesHint');
      return;
    }
    const group = planGroup.trim().slice(0, 40);
    const plan: WorkoutPlan = {
      id: makeId(),
      title: trimmed,
      ...(group ? { group } : {}),
      exercises: planExercises,
      createdAt: new Date().toISOString(),
    };
    const next = await savePlan(plan);
    setPlans(next);
    setPlanVisible(false);
    setPlanErrorKey(null);
  };

  const startFromPlan = (plan: WorkoutPlan) => {
    const nextThumbs: Record<string, string> = {};
    const nextExercises: WorkoutExercise[] = plan.exercises.map((item) => {
      const id = makeId();
      const library = LIBRARY_EXERCISES.find(
        (e) => e.name === item.name || displayName(e, i18n.language) === item.name
      );
      if (library?.imageUrls[0]) nextThumbs[id] = library.imageUrls[0];
      return {
        id,
        name: item.name,
        bodyPart: item.bodyPart,
        restSeconds: item.restSeconds,
        ...(item.note ? { note: item.note } : {}),
        sets: [],
      };
    });
    setSessionTitle(plan.title);
    setExercises(nextExercises);
    setThumbs(nextThumbs);
    setSetDrafts({});
    setErrorKey(null);
    setStartedAtMs(clockNow());
    setLogging(true);
  };

  const openPlanMenu = (plan: WorkoutPlan) =>
    setMenu({
      title: plan.title,
      buttons: [
        {
          label: t('workout.changePlanGroup'),
          onPress: () => {
            setMoveGroupText(plan.group ?? '');
            setPlanToGroup(plan);
          },
        },
        ...(plan.group
          ? [
              {
                label: t('workout.removePlanGroup'),
                onPress: () => {
                  const updated = { ...plan };
                  delete updated.group;
                  void savePlan(updated).then(setPlans);
                },
              },
            ]
          : []),
        {
          label: t('workout.deletePlanButton'),
          style: 'destructive',
          onPress: () => {
            void deletePlan(plan.id).then(setPlans);
          },
        },
        { label: t('workout.cancelButton') },
      ],
    });

  const handlePickLibraryExercise = (exercise: LibraryExercise) => {
    const name = displayName(exercise, i18n.language);
    if (pickerMode === 'plan') {
      setPlanExercises((prev) => [
        ...prev,
        {
          id: makeId(),
          name,
          bodyPart: exercise.bodyPart,
          restSeconds: 0,
        },
      ]);
      setPlanErrorKey(null);
      setPickerVisible(false);
      setPlanVisible(true);
      return;
    }
    setSavedBanner(false);
    const id = makeId();
    // The library image assigned to this exercise becomes its thumbnail (manual entries keep the body figure).
    if (exercise.imageUrls[0]) setThumbs((prev) => ({ ...prev, [id]: exercise.imageUrls[0] }));
    // Picks add the exercise immediately — no extra confirmation step. Rest stays off until the user enables it.
    setExercises((prev) => [
      ...prev,
      {
        id,
        // The visible (localized) name is stored, like a manual entry.
        // shortcut: changing app language breaks "previous set" matching across old sessions
        name,
        bodyPart: exercise.bodyPart,
        restSeconds: 0,
        sets: [],
      },
    ]);
    setPickerVisible(false);
    setErrorKey(null);
  };

  const handleSelectUnit = async (unitId: string) => {
    const next = await setSelectedWeightUnit(unitId);
    setUnitsState(next);
  };

  // Custom exercises are filled in their own sheet; adding closes both modals.
  const handleAddCustomExercise = () => {
    const trimmed = exerciseName.trim();
    if (!trimmed) {
      setErrorKey('workout.validation.exerciseNameRequired');
      return;
    }
    if (pickerMode === 'plan') {
      setPlanExercises((prev) => [
        ...prev,
        {
          id: makeId(),
          name: trimmed,
          bodyPart: customBodyPart,
          restSeconds: 0,
        },
      ]);
      setPlanErrorKey(null);
      setExerciseName('');
      setCustomExerciseVisible(false);
      setPickerVisible(false);
      setPlanVisible(true);
      setErrorKey(null);
      return;
    }
    setSavedBanner(false);
    setExercises((prev) => [
      ...prev,
      {
        id: makeId(),
        name: trimmed,
        bodyPart: customBodyPart,
        restSeconds: 0,
        sets: [],
      },
    ]);
    setExerciseName('');
    setCustomExerciseVisible(false);
    setPickerVisible(false);
    setErrorKey(null);
  };

  const handleSelectRest = (seconds: number) => {
    const exerciseId = restPickerFor;
    setRestPickerFor(null);
    if (!exerciseId) return;
    if (exerciseId === 'all') {
      setExercises((prev) => prev.map((e) => ({ ...e, restSeconds: seconds })));
      if (seconds === 0 && timer) stopRest();
      return;
    }
    setExercises((prev) => prev.map((e) => (e.id === exerciseId ? { ...e, restSeconds: seconds } : e)));
    if (seconds === 0 && stopForExercise(timer, exerciseId) !== timer) stopRest();
  };

  const moveExercise = (exerciseId: string, delta: -1 | 1) =>
    setExercises((prev) => {
      const from = prev.findIndex((e) => e.id === exerciseId);
      const to = from + delta;
      if (from < 0 || to < 0 || to >= prev.length) return prev;
      const next = [...prev];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });

  const removeExercise = (exerciseId: string) => {
    if (stopForExercise(timer, exerciseId) !== timer) stopRest();
    setExercises((prev) => prev.filter((e) => e.id !== exerciseId));
  };

  const openExerciseMenu = (exercise: WorkoutExercise, index: number) =>
    setMenu({
      title: exercise.name,
      buttons: [
        ...(index > 0
          ? [{ label: t('workout.moveUp'), onPress: () => moveExercise(exercise.id, -1) }]
          : []),
        ...(index < exercises.length - 1
          ? [{ label: t('workout.moveDown'), onPress: () => moveExercise(exercise.id, 1) }]
          : []),
        {
          label: t('workout.removeExercise'),
          onPress: () => removeExercise(exercise.id),
          style: 'destructive' as const,
        },
        { label: t('workout.cancelButton') },
      ],
    });

  /** Picks the photo from the camera or the library, copying it into app storage. */
  const pickPhoto = async (source: 'camera' | 'library') => {
    setPhotoError(false);
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setPhotoError(true);
      return;
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ allowsEditing: true, quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    // The picker works in the system-clearable cache; copy into the documents dir.
    const destination = new File(Paths.document, `workout-photo-${makeId()}.jpg`);
    await new File(result.assets[0].uri).copy(destination, { overwrite: true });
    setFinishPhoto(destination.uri);
  };

  const openPhotoMenu = () =>
    setMenu({
      title: finishPhoto ? t('workout.changePhoto') : t('workout.addPhoto'),
      buttons: [
        { label: t('workout.takePhoto'), onPress: () => void pickPhoto('camera') },
        { label: t('workout.chooseFromGallery'), onPress: () => void pickPhoto('library') },
        ...(finishPhoto
          ? [{ label: t('workout.removePhoto'), onPress: () => setFinishPhoto(null), style: 'destructive' as const }]
          : []),
        { label: t('workout.cancelButton') },
      ],
    });

  const handleAddSet = (exerciseId: string) => {
    setSavedBanner(false);
    const exercise = exercises.find((e) => e.id === exerciseId);
    const last = exercise?.sets[exercise.sets.length - 1];
    const setId = makeId();
    // A new row starts with the previous set's values.
    setSetDrafts((prev) => ({ ...prev, [setId]: last && prev[last.id] ? { ...prev[last.id], rpe: '' } : EMPTY_DRAFT }));
    setExercises((prev) =>
      prev.map((e) =>
        e.id === exerciseId
          ? { ...e, sets: [...e.sets, { id: setId, weightKg: 0, reps: 0, completed: false }] }
          : e
      )
    );
  };

  const updateDraft = (setId: string, patch: Partial<SetDraft>) =>
    setSetDrafts((prev) => ({ ...prev, [setId]: { ...(prev[setId] ?? EMPTY_DRAFT), ...patch } }));

  const updateNote = (exerciseId: string, note: string) =>
    setExercises((prev) => prev.map((e) => (e.id === exerciseId ? { ...e, note } : e)));

  const handleToggleSet = (exercise: WorkoutExercise, setId: string) => {
    setSavedBanner(false);
    const current = exercise.sets.find((s) => s.id === setId);
    if (!current) return;

    if (current.completed) {
      setExercises((prev) =>
        prev.map((e) =>
          e.id === exercise.id
            ? { ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, completed: false } : s)) }
            : e
        )
      );
      if (stopForSet(timer, setId) !== timer) stopRest();
      return;
    }

    // Empty fields fall back to the greyed-out values from the previous session.
    const previous = getPreviousSet(history, exercise.name, exercise.sets.indexOf(current));
    const stored = setDrafts[setId] ?? EMPTY_DRAFT;
    const draft = {
      ...stored,
      weight:
        stored.weight.trim() === '' && previous
          ? formatWeightValue(fromKg(previous.weightKg, activeUnit))
          : stored.weight,
      reps: stored.reps.trim() === '' && previous ? String(previous.reps) : stored.reps,
    };
    const parsedWeight = Number(draft.weight.replace(',', '.'));
    const parsedReps = Number(draft.reps);
    if (
      draft.weight.trim() === '' ||
      !Number.isFinite(parsedWeight) ||
      parsedWeight < 0 ||
      !Number.isFinite(parsedReps) ||
      parsedReps < 1
    ) {
      setErrorKey('workout.validation.invalidSet');
      return;
    }

    const rpe = parseRpe(draft.rpe);
    if (rpe === null) {
      setErrorKey('workout.validation.invalidRpe');
      return;
    }

    setExercises((prev) =>
      prev.map((e) =>
        e.id === exercise.id
          ? {
              ...e,
              sets: e.sets.map((s) =>
                s.id === setId
                  ? { ...s, weightKg: toKg(parsedWeight, activeUnit), reps: Math.round(parsedReps), completed: true, rpe }
                  : s
              ),
            }
          : e
      )
    );
    setErrorKey(null);
    updateDraft(setId, { weight: draft.weight, reps: draft.reps });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const next = startRestTimer(exercise.restSeconds, setId, exercise.id, clockNow());
    if (next) {
      setTimer(next); // replaces any running timer: counting restarts from the full rest
      scheduleRest(exercise.restSeconds);
    }
  };

  // "Zakończ" validates, then asks for a name; confirmFinish does the actual save.
  const handleFinish = () => {
    if (completedExercises.every((e) => e.sets.length === 0)) {
      setErrorKey('workout.validation.noCompletedSets');
      return;
    }
    setFinishTitle(sessionTitle);
    setFinishVisible(true);
  };

  const confirmFinish = async () => {
    const saved = completedExercises.filter((e) => e.sets.length > 0);
    const now = new Date().toISOString();
    const session: WorkoutSession = {
      // Reused while editing so the save overwrites instead of duplicating.
      id: editSessionId ?? makeId(),
      title: finishTitle.trim() || sessionTitle.trim() || t('workout.defaultSessionTitle'),
      bodyParts: Array.from(new Set<BodyPartId>(saved.map((e) => e.bodyPart))),
      exercises: saved,
      visibility: 'private',
      startedAt: new Date(startedAtMs).toISOString(),
      completedAt: now,
      updatedAt: now,
      // Free-form description written in the finish sheet (Hevy-like).
      ...(finishNote.trim() ? { note: finishNote.trim().slice(0, 500) } : {}),
      ...(finishPhoto ? { photoUrl: finishPhoto } : {}),
    };

    setFinishVisible(false);
    await saveWorkoutSession(session);
    void pushSession(session); // fire-and-forget: local save never waits on sync
    setHistory(await loadWorkoutSessions());
    resetWorkout();
    setSavedBanner(true);
  };

  const handleDiscard = () =>
    setMenu({
      title: t('workout.discardConfirmTitle'),
      message: t('workout.discardConfirmBody'),
      buttons: [
        { label: t('workout.discardButton'), style: 'destructive', onPress: resetWorkout },
        { label: t('workout.cancelButton') },
      ],
    });

  if (!logging) {
    const bigButton = [
      styles.bigButton,
      { backgroundColor: colors.card, borderColor: colors.border },
    ];
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ThemedText type="title">{t('workout.title')}</ThemedText>

          {savedBanner ? (
            <View
              testID="workout-saved-banner"
              style={[styles.banner, { backgroundColor: colors.accentMuted, borderColor: colors.accent }]}>
              <ThemedText style={[styles.bannerText, { color: colors.accent }]}>
                {t('workout.savedBanner')}
              </ThemedText>
            </View>
          ) : null}

          <PressableScale
            testID="start-empty-workout-button"
            accessibilityRole="button"
            onPress={startWorkout}
            style={bigButton}>
            <Ionicons name="add" size={28} color={colors.text} />
            <ThemedText style={styles.bigButtonText}>{t('workout.startEmptyWorkout')}</ThemedText>
          </PressableScale>

          <ThemedText type="subtitle">{t('workout.plansTitle')}</ThemedText>
          <View style={styles.inlineRow}>
            <PressableScale
              testID="new-plan-button"
              accessibilityRole="button"
              onPress={openNewPlan}
              style={[bigButton, styles.flexibleInput]}>
              <Ionicons name="clipboard-outline" size={22} color={colors.text} />
              <ThemedText style={styles.bigButtonText} numberOfLines={2}>
                {t('workout.newPlan')}
              </ThemedText>
            </PressableScale>
            <PressableScale
              testID="discover-button"
              accessibilityRole="button"
              onPress={() => router.push('/library')}
              style={[bigButton, styles.flexibleInput]}>
              <Ionicons name="search-outline" size={22} color={colors.text} />
              <ThemedText style={styles.bigButtonText} numberOfLines={2}>
                {t('workout.discover')}
              </ThemedText>
            </PressableScale>
          </View>

          {plans.length === 0 ? (
            <ThemedText style={{ color: colors.secondaryText }}>{t('workout.noPlansHint')}</ThemedText>
          ) : (
            groupedPlans.map((section) => {
              const showHeader = section.name.length > 0 || existingPlanGroups.length > 0;
              return (
                <View key={section.key} style={styles.planSection}>
                  {showHeader ? (
                    <View
                      testID={section.name ? `plan-group-${section.name}` : 'plan-group-ungrouped'}
                      style={styles.planGroupHeader}>
                      <Ionicons
                        name={section.name ? 'folder-outline' : 'albums-outline'}
                        size={18}
                        color={colors.secondaryText}
                      />
                      <ThemedText style={[styles.planGroupTitle, { color: colors.secondaryText }]}>
                        {section.name || t('workout.ungroupedPlans')}
                      </ThemedText>
                    </View>
                  ) : null}
                  {section.items.map((plan) => (
                    <View
                      key={plan.id}
                      testID={`plan-card-${plan.id}`}
                      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                      <View style={styles.exerciseHeader}>
                        <View style={styles.exerciseName}>
                          <ThemedText type="defaultSemiBold">{plan.title}</ThemedText>
                          <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                            {t('workout.planExercisesCount', { count: plan.exercises.length })}
                          </ThemedText>
                        </View>
                        <PressableScale
                          testID={`start-plan-${plan.id}`}
                          accessibilityRole="button"
                          onPress={() => startFromPlan(plan)}
                          style={[styles.primaryButton, { backgroundColor: colors.accent, minHeight: 44 }]}>
                          <ThemedText style={[styles.buttonText, { color: colors.onAccent }]}>
                            {t('workout.startPlanButton')}
                          </ThemedText>
                        </PressableScale>
                        <PressableScale
                          testID={`plan-menu-${plan.id}`}
                          accessibilityRole="button"
                          accessibilityLabel={t('workout.planMenuLabel')}
                          onPress={() => openPlanMenu(plan)}
                          style={styles.iconButton}>
                          <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
                        </PressableScale>
                      </View>
                    </View>
                  ))}
                </View>
              );
            })
          )}
        </ScrollView>

        <Modal
          visible={planVisible}
          animationType="slide"
          onRequestClose={() => setPlanVisible(false)}>
          <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
            <ModalHeader
              title={t('workout.newPlan')}
              closeTestID="close-plan-button"
              onClose={() => setPlanVisible(false)}
            />
            <ScrollView contentContainerStyle={styles.pickerList} keyboardShouldPersistTaps="handled">
              <TextInput
                testID="plan-title-input"
                value={planTitle}
                onChangeText={setPlanTitle}
                placeholder={t('workout.planTitlePlaceholder')}
                placeholderTextColor={colors.secondaryText}
                maxLength={60}
                style={[
                  styles.input,
                  { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
                ]}
              />
              <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                {t('workout.planGroupLabel')}
              </ThemedText>
              <TextInput
                testID="plan-group-input"
                value={planGroup}
                onChangeText={setPlanGroup}
                placeholder={t('workout.planGroupPlaceholder')}
                placeholderTextColor={colors.secondaryText}
                maxLength={40}
                style={[
                  styles.input,
                  { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
                ]}
              />
              {existingPlanGroups.length > 0 ? (
                <View style={styles.chipRow}>
                  {existingPlanGroups.map((group) => {
                    const selected = planGroup.trim() === group;
                    return (
                      <PressableScale
                        key={group}
                        testID={`plan-group-chip-${group}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setPlanGroup(selected ? '' : group)}
                        style={[
                          styles.unitChip,
                          {
                            backgroundColor: selected ? colors.accent : colors.secondaryBackground,
                            borderColor: selected ? colors.accent : colors.border,
                          },
                        ]}>
                        <ThemedText style={[styles.unitChipText, { color: selected ? colors.onAccent : colors.text }]}>
                          {group}
                        </ThemedText>
                      </PressableScale>
                    );
                  })}
                </View>
              ) : null}
              {planExercises.map((exercise) => (
                <View
                  key={exercise.id}
                  testID={`plan-exercise-${exercise.id}`}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.exerciseHeader}>
                    <View style={styles.exerciseName}>
                      <ThemedText type="defaultSemiBold">{exercise.name}</ThemedText>
                      <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                        {t(`workout.bodyParts.${exercise.bodyPart}`)}
                      </ThemedText>
                    </View>
                    <PressableScale
                      testID={`plan-remove-exercise-${exercise.id}`}
                      accessibilityRole="button"
                      accessibilityLabel={t('workout.removeExercise')}
                      onPress={() =>
                        setPlanExercises((prev) => prev.filter((item) => item.id !== exercise.id))
                      }
                      style={styles.iconButton}>
                      <Ionicons name="trash-outline" size={20} color={colors.danger} />
                    </PressableScale>
                  </View>
                </View>
              ))}
              <PressableScale
                testID="plan-add-exercise-button"
                accessibilityRole="button"
                onPress={() => openPicker('plan')}
                style={[styles.restButton, styles.centered, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
                <Ionicons name="add" size={20} color={colors.text} />
                <ThemedText style={styles.buttonText}>{t('workout.addExerciseButton')}</ThemedText>
              </PressableScale>
              {planErrorKey ? (
                <ThemedText testID="plan-error-text" style={[styles.errorText, { color: colors.danger }]}>
                  {t(planErrorKey)}
                </ThemedText>
              ) : null}
              <PressableScale
                testID="save-plan-button"
                accessibilityRole="button"
                onPress={() => void handleSavePlan()}
                style={[styles.saveButton, { backgroundColor: colors.accent }]}>
                <ThemedText style={[styles.buttonText, { color: colors.onAccent }]}>
                  {t('workout.savePlanButton')}
                </ThemedText>
              </PressableScale>
            </ScrollView>
          </SafeAreaView>
        </Modal>

        <Modal
          visible={pickerVisible}
          animationType="slide"
          onRequestClose={closePicker}>
          <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
            <ModalHeader
              title={t('workout.addExerciseSection')}
              closeTestID="close-library-picker-button"
              onClose={closePicker}
            />
            <FlatList
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.pickerList}
              data={searchLibraryExercises(pickerQuery, pickerFilter === 'all' ? undefined : pickerFilter)}
              keyExtractor={(exercise) => exercise.id}
              renderItem={({ item: exercise }) => (
                <PressableScale
                  testID={`picker-exercise-${exercise.id}`}
                  accessibilityRole="button"
                  onPress={() => handlePickLibraryExercise(exercise)}
                  style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <ThemedText type="defaultSemiBold">{displayName(exercise, i18n.language)}</ThemedText>
                  <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                    {t(`workout.bodyParts.${exercise.bodyPart}`)} · {exercise.defaultRestSeconds}s
                  </ThemedText>
                </PressableScale>
              )}
              ListHeaderComponent={
                <View style={styles.pickerListHeader}>
                  <View style={styles.inlineRow}>
                    <SearchInput
                      testID="picker-search-input"
                      value={pickerQuery}
                      onChangeText={setPickerQuery}
                      placeholder={t('workout.librarySearchPlaceholder')}
                      compact
                      style={styles.flexibleInput}
                    />
                    <PressableScale
                      testID="picker-filter-menu"
                      accessibilityRole="button"
                      accessibilityLabel={t('workout.filterMenuLabel')}
                      onPress={() => setFilterMenuVisible(true)}
                      style={[styles.iconButton, styles.squareButton, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
                      <Ionicons name="menu" size={22} color={colors.text} />
                    </PressableScale>
                  </View>
                  <PressableScale
                    testID="open-custom-exercise-button"
                    accessibilityRole="button"
                    onPress={() => setCustomExerciseVisible(true)}
                    style={[styles.customExerciseButton, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
                    <Ionicons name="add-circle-outline" size={16} color={colors.accent} />
                    <ThemedText style={styles.customExerciseHint}>
                      {t('workout.customExerciseButton')}
                    </ThemedText>
                  </PressableScale>
                  <ThemedText type="defaultSemiBold">{t('workout.libraryPickerTitle')}</ThemedText>
                </View>
              }
            />
          </SafeAreaView>
        </Modal>

        <Modal
          visible={filterMenuVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setFilterMenuVisible(false)}>
          <Pressable
            style={styles.filterOverlay}
            onPress={() => setFilterMenuVisible(false)}>
            <View
              style={[styles.filterSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {(['all', ...BODY_PART_IDS] as const).map((id) => {
                const selected = pickerFilter === id;
                return (
                  <PressableScale
                    key={id}
                    testID={`picker-filter-${id}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setPickerFilter(id);
                      setFilterMenuVisible(false);
                    }}
                    style={[
                      styles.filterRow,
                      { backgroundColor: selected ? colors.accentMuted : 'transparent', borderColor: selected ? colors.accent : colors.border },
                    ]}>
                    <ThemedText style={[styles.filterRowText, { color: selected ? colors.accent : colors.text }]}>
                      {id === 'all' ? t('exerciseLibrary.filterAll') : t(`workout.bodyParts.${id}`)}
                    </ThemedText>
                    {selected ? <Ionicons name="checkmark" size={20} color={colors.accent} /> : null}
                  </PressableScale>
                );
              })}
            </View>
          </Pressable>
        </Modal>

        <Modal
          visible={customExerciseVisible}
          animationType="slide"
          onRequestClose={() => setCustomExerciseVisible(false)}>
          <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
            <ModalHeader
              title={t('workout.customExerciseTitle')}
              closeTestID="close-custom-exercise-button"
              onClose={() => setCustomExerciseVisible(false)}
            />
            <ScrollView contentContainerStyle={styles.pickerList} keyboardShouldPersistTaps="handled">
              <TextInput
                testID="exercise-name-input"
                value={exerciseName}
                onChangeText={setExerciseName}
                placeholder={t('workout.exerciseNamePlaceholder')}
                placeholderTextColor={colors.secondaryText}
                autoFocus
                style={[styles.input, { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}
              />
              <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                {t('workout.bodyPartLabel')}
              </ThemedText>
              <View style={styles.chipRow}>
                {BODY_PART_IDS.map((id) => {
                  const selected = customBodyPart === id;
                  return (
                    <PressableScale
                      key={id}
                      testID={`custom-body-part-${id}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setCustomBodyPart(id)}
                      style={[
                        styles.unitChip,
                        {
                          backgroundColor: selected ? colors.accent : colors.secondaryBackground,
                          borderColor: selected ? colors.accent : colors.border,
                        },
                      ]}>
                      <ThemedText
                        style={[styles.unitChipText, { color: selected ? colors.onAccent : colors.text }]}>
                        {t(`workout.bodyParts.${id}`)}
                      </ThemedText>
                    </PressableScale>
                  );
                })}
              </View>
              {errorKey ? (
                <ThemedText testID="workout-modal-error-text" style={[styles.errorText, { color: colors.danger }]}>
                  {t(errorKey)}
                </ThemedText>
              ) : null}
              <PressableScale
                testID="add-exercise-button"
                accessibilityRole="button"
                onPress={handleAddCustomExercise}
                style={[styles.saveButton, { backgroundColor: colors.accent }]}>
                <ThemedText style={[styles.buttonText, { color: colors.onAccent }]}>
                  {t('workout.addExerciseButton')}
                </ThemedText>
              </PressableScale>
            </ScrollView>
          </SafeAreaView>
        </Modal>

        <Modal
          visible={planToGroup !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setPlanToGroup(null)}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.finishOverlay}>
            <View
              style={[
                styles.finishSheet,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  paddingBottom: Math.max(20, insets.bottom + 12),
                },
              ]}>
              <ThemedText type="subtitle">{t('workout.changePlanGroup')}</ThemedText>
              <TextInput
                testID="move-plan-group-input"
                value={moveGroupText}
                onChangeText={setMoveGroupText}
                placeholder={t('workout.planGroupPlaceholder')}
                placeholderTextColor={colors.secondaryText}
                maxLength={40}
                autoFocus
                style={[
                  styles.input,
                  { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
                ]}
              />
              {existingPlanGroups.length > 0 ? (
                <View style={styles.chipRow}>
                  {existingPlanGroups.map((group) => {
                    const selected = moveGroupText.trim() === group;
                    return (
                      <PressableScale
                        key={group}
                        testID={`move-plan-group-chip-${group}`}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setMoveGroupText(group)}
                        style={[
                          styles.unitChip,
                          {
                            backgroundColor: selected ? colors.accent : colors.secondaryBackground,
                            borderColor: selected ? colors.accent : colors.border,
                          },
                        ]}>
                        <ThemedText style={[styles.unitChipText, { color: selected ? colors.onAccent : colors.text }]}>
                          {group}
                        </ThemedText>
                      </PressableScale>
                    );
                  })}
                </View>
              ) : null}
              <View style={styles.inlineRow}>
                <PressableScale
                  testID="cancel-plan-group-button"
                  accessibilityRole="button"
                  onPress={() => setPlanToGroup(null)}
                  style={[styles.finishButton, { borderColor: colors.border }]}>
                  <ThemedText style={styles.buttonText}>{t('workout.cancelButton')}</ThemedText>
                </PressableScale>
                <PressableScale
                  testID="save-plan-group-button"
                  accessibilityRole="button"
                  onPress={() => void handleSavePlanGroup(moveGroupText)}
                  style={[styles.finishButton, { backgroundColor: colors.accent, borderColor: colors.accent }]}>
                  <ThemedText style={[styles.buttonText, { color: colors.onAccent }]}>
                    {t('workout.savePlanButton')}
                  </ThemedText>
                </PressableScale>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        <ThemedAlert
          visible={menu !== null}
          title={menu?.title ?? ''}
          message={menu?.message}
          buttons={menu?.buttons ?? []}
          onCancel={() => setMenu(null)}
        />
      </SafeAreaView>
    );
  }

  const stat = (label: string, value: string, testID?: string) => (
    <View style={styles.stat}>
      <ThemedText style={[styles.label, { color: colors.secondaryText }]}>{label}</ThemedText>
      <ThemedText testID={testID} type="defaultSemiBold">
        {value}
      </ThemedText>
    </View>
  );
  const inputStyle = [
    styles.setInput,
    styles.setCell,
    { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
  ];

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, timer ? styles.scrollWithTimer : null]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <View style={styles.headerActions}>
            <PressableScale
              testID="collapse-workout-button"
              accessibilityRole="button"
              accessibilityLabel={t('workout.collapseLabel')}
              onPress={() => router.navigate('/')}
              style={styles.iconButton}>
              <Ionicons name="chevron-down" size={26} color={colors.text} />
            </PressableScale>
            <ThemedText type="title">{t('workout.title')}</ThemedText>
          </View>
          <View style={styles.headerActions}>
          <PressableScale
            testID="rest-all-button"
            accessibilityRole="button"
            accessibilityLabel={t('workout.restAllLabel')}
            onPress={() => setRestPickerFor('all')}
            style={styles.iconButton}>
            <Ionicons name="timer-outline" size={24} color={colors.text} />
          </PressableScale>
          <PressableScale
            testID="finish-workout-button"
            accessibilityRole="button"
            onPress={handleFinish}
            style={[styles.primaryButton, { backgroundColor: colors.accent }]}>
            <ThemedText style={[styles.buttonText, { color: colors.onAccent }]}>
              {t('workout.finishButton')}
            </ThemedText>
          </PressableScale>
          </View>
        </View>

        <View style={[styles.statsStrip, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.statsRow}>
            <SessionDuration startedAtMs={startedAtMs} label={t('workout.durationLabel')} />
            {stat(t('workout.volumeLabel'), `${formattedVolume} ${activeUnitLabel}`, 'workout-volume-badge')}
            {stat(t('workout.setsLabel'), String(completedSetCount), 'workout-sets-count')}
          </View>
          <BodyPartGraph exercises={exercises} />
        </View>

        {errorKey ? (
          <ThemedText testID="workout-error-text" style={[styles.errorText, { color: colors.danger }]}>
            {t(errorKey)}
          </ThemedText>
        ) : null}

        {exercises.length === 0 ? (
          <View
            style={[styles.card, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
            <ThemedText style={{ color: colors.secondaryText }}>
              {t('workout.emptyExercisesHint')}
            </ThemedText>
          </View>
        ) : (
          exercises.map((exercise, exerciseIndex) => (
            <View
              key={exercise.id}
              testID={`exercise-card-${exercise.id}`}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.exerciseHeader}>
                {thumbs[exercise.id] ? (
                  <Image
                    testID={`exercise-thumb-${exercise.id}`}
                    source={thumbs[exercise.id]}
                    contentFit="cover"
                    style={[styles.thumb, { backgroundColor: colors.secondaryBackground }]}
                  />
                ) : (
                  <View
                    testID={`exercise-avatar-${exercise.id}`}
                    style={[styles.avatar, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
                    <BodySilhouette
                      counts={{ [exercise.bodyPart]: 1 }}
                      view={exercise.bodyPart === 'back' ? 'back' : 'front'}
                      height={24}
                    />
                  </View>
                )}
                <ThemedText type="defaultSemiBold" style={styles.exerciseName}>
                  {exercise.name}
                </ThemedText>
                <PressableScale
                  testID={`exercise-menu-${exercise.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={t('workout.exerciseMenuLabel')}
                  onPress={() => openExerciseMenu(exercise, exerciseIndex)}
                  style={styles.iconButton}>
                  <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
                </PressableScale>
              </View>
              <TextInput
                testID={`exercise-note-${exercise.id}`}
                value={exercise.note ?? ''}
                onChangeText={(note) => updateNote(exercise.id, note)}
                placeholder={t('workout.notePlaceholder')}
                placeholderTextColor={colors.secondaryText}
                maxLength={500}
                multiline
                style={[styles.noteInput, { color: colors.text }]}
              />
              <PressableScale
                testID={`rest-button-${exercise.id}`}
                accessibilityRole="button"
                onPress={() => setRestPickerFor(exercise.id)}
                style={[styles.restButton, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
                <Ionicons name="timer-outline" size={18} color={colors.text} />
                <ThemedText style={styles.buttonText}>
                  {t('workout.restLabel')}: {exercise.restSeconds > 0 ? formatClock(exercise.restSeconds) : '--'}
                </ThemedText>
              </PressableScale>

              <View style={styles.setRow}>
                <ThemedText style={[styles.label, styles.setNumber, { color: colors.secondaryText }]}>
                  {t('workout.setColumn')}
                </ThemedText>
                <ThemedText style={[styles.label, styles.setCell, { color: colors.secondaryText }]}>
                  {activeUnitLabel.toUpperCase()}
                </ThemedText>
                <ThemedText style={[styles.label, styles.setCell, { color: colors.secondaryText }]}>
                  {t('workout.repsColumn')}
                </ThemedText>
                <ThemedText style={[styles.label, styles.setCell, { color: colors.secondaryText }]}>
                  {t('workout.rpeColumn')}
                </ThemedText>
                <View style={styles.setCheck} />
              </View>

              {exercise.sets.map((set, index) => {
                const draft = setDrafts[set.id] ?? EMPTY_DRAFT;
                const previous = previousSets(exercise.name)?.[index];
                return (
                  <Animated.View key={set.id} entering={FadeIn.duration(150)} style={styles.setRow}>
                    <ThemedText type="defaultSemiBold" style={styles.setNumber}>
                      {index + 1}
                    </ThemedText>
                    <TextInput
                      testID={`set-weight-input-${set.id}`}
                      placeholder={previous ? formatWeightValue(fromKg(previous.weightKg, activeUnit)) : undefined}
                      placeholderTextColor={colors.secondaryText}
                      value={draft.weight}
                      onChangeText={(weight) => updateDraft(set.id, { weight })}
                      keyboardType="decimal-pad"
                      editable={!set.completed}
                      style={inputStyle}
                    />
                    <TextInput
                      testID={`set-reps-input-${set.id}`}
                      placeholder={previous ? String(previous.reps) : undefined}
                      placeholderTextColor={colors.secondaryText}
                      value={draft.reps}
                      onChangeText={(reps) => updateDraft(set.id, { reps })}
                      keyboardType="numeric"
                      editable={!set.completed}
                      style={inputStyle}
                    />
                    <TextInput
                      testID={`set-rpe-input-${set.id}`}
                      value={draft.rpe}
                      onChangeText={(rpe) => updateDraft(set.id, { rpe })}
                      keyboardType="decimal-pad"
                      editable={!set.completed}
                      style={inputStyle}
                    />
                    <PressableScale
                      testID={`set-check-${set.id}`}
                      accessibilityRole="checkbox"
                      accessibilityLabel={t('workout.setDoneLabel')}
                      accessibilityState={{ checked: set.completed }}
                      onPress={() => handleToggleSet(exercise, set.id)}
                      style={[
                        styles.setCheck,
                        {
                          backgroundColor: set.completed ? colors.accent : colors.secondaryBackground,
                          borderColor: set.completed ? colors.accent : colors.border,
                        },
                      ]}>
                      <Ionicons name="checkmark" size={20} color={set.completed ? colors.onAccent : colors.secondaryText} />
                    </PressableScale>
                  </Animated.View>
                );
              })}

              <PressableScale
                testID={`add-set-button-${exercise.id}`}
                accessibilityRole="button"
                onPress={() => handleAddSet(exercise.id)}
                style={[styles.restButton, styles.centered, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
                <Ionicons name="add" size={20} color={colors.text} />
                <ThemedText style={styles.buttonText}>{t('workout.addSetButton')}</ThemedText>
              </PressableScale>
            </View>
          ))
        )}

        <PressableScale
          testID="open-add-exercise-button"
          accessibilityRole="button"
          onPress={() => openPicker('workout')}
          style={[styles.saveButton, styles.rowCenter, { backgroundColor: colors.accent }]}>
          <Ionicons name="add" size={22} color={colors.onAccent} />
          <ThemedText style={[styles.buttonText, { color: colors.onAccent }]}>
            {t('workout.addExerciseButton')}
          </ThemedText>
        </PressableScale>

        <View style={styles.inlineRow}>
          <PressableScale
            testID="open-settings-button"
            accessibilityRole="button"
            onPress={() => setSettingsVisible(true)}
            style={[styles.bottomButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ThemedText style={styles.buttonText}>{t('workout.settingsButton')}</ThemedText>
          </PressableScale>
          <PressableScale
            testID="discard-workout-button"
            accessibilityRole="button"
            onPress={handleDiscard}
            style={[styles.bottomButton, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ThemedText style={[styles.buttonText, { color: colors.danger }]}>
              {t('workout.discardButton')}
            </ThemedText>
          </PressableScale>
        </View>
      </ScrollView>

      {timer ? (
        <View style={styles.timerDock}>
          <RestTimerBar
            endsAt={timer.endsAt}
            onAdjust={handleAdjustRest}
            onSkip={stopRest}
            onFinish={handleRestFinished}
          />
        </View>
      ) : null}

      <Modal
        visible={settingsVisible}
        animationType="slide"
        onRequestClose={() => setSettingsVisible(false)}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
          <ModalHeader
            title={t('workout.settingsTitle')}
            closeTestID="close-settings-button"
            onClose={() => setSettingsVisible(false)}
          />
          <ScrollView contentContainerStyle={styles.pickerList} keyboardShouldPersistTaps="handled">
            <TextInput
              testID="workout-title-input"
              value={sessionTitle}
              onChangeText={setSessionTitle}
              placeholder={t('workout.sessionTitlePlaceholder')}
              placeholderTextColor={colors.secondaryText}
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
              ]}
            />
            <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
              {t('settings.defaultUnitLabel')}
            </ThemedText>
            <View style={styles.chipRow}>
              {allUnits.map((unit) => {
                const selected = unit.id === activeUnit.id;
                return (
                  <PressableScale
                    key={unit.id}
                    testID={`workout-unit-${unit.id}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      void handleSelectUnit(unit.id);
                    }}
                    style={[
                      styles.unitChip,
                      {
                        backgroundColor: selected ? colors.accent : colors.secondaryBackground,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}>
                    <ThemedText
                      style={[styles.unitChipText, { color: selected ? colors.onAccent : colors.text }]}>
                      {getUnitLabel(unit, t)}
                    </ThemedText>
                  </PressableScale>
                );
              })}
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={pickerVisible}
        animationType="slide"
        onRequestClose={closePicker}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
          <ModalHeader
            title={t('workout.addExerciseSection')}
            closeTestID="close-library-picker-button"
            onClose={closePicker}
          />
          <FlatList
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.pickerList}
            data={searchLibraryExercises(pickerQuery, pickerFilter === 'all' ? undefined : pickerFilter)}
            keyExtractor={(exercise) => exercise.id}
            renderItem={({ item: exercise }) => (
              <PressableScale
                testID={`picker-exercise-${exercise.id}`}
                accessibilityRole="button"
                onPress={() => handlePickLibraryExercise(exercise)}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <ThemedText type="defaultSemiBold">{displayName(exercise, i18n.language)}</ThemedText>
                <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
                  {t(`workout.bodyParts.${exercise.bodyPart}`)} · {exercise.defaultRestSeconds}s
                </ThemedText>
              </PressableScale>
            )}
            ListHeaderComponent={
              <View style={styles.pickerListHeader}>
                <View style={styles.inlineRow}>
                  <SearchInput
                    testID="picker-search-input"
                    value={pickerQuery}
                    onChangeText={setPickerQuery}
                    placeholder={t('workout.librarySearchPlaceholder')}
                    compact
                    style={styles.flexibleInput}
                  />
                  {/* Hamburger opens the body-part filter drawer. */}
                  <PressableScale
                    testID="picker-filter-menu"
                    accessibilityRole="button"
                    accessibilityLabel={t('workout.filterMenuLabel')}
                    onPress={() => setFilterMenuVisible(true)}
                    style={[styles.iconButton, styles.squareButton, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
                    <Ionicons name="menu" size={22} color={colors.text} />
                  </PressableScale>
                </View>

                {/* Custom exercises: just a plus with a hint, data in its own sheet. */}
                <PressableScale
                  testID="open-custom-exercise-button"
                  accessibilityRole="button"
                  onPress={() => setCustomExerciseVisible(true)}
                  style={[styles.customExerciseButton, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
                  <Ionicons name="add-circle-outline" size={16} color={colors.accent} />
                  <ThemedText style={styles.customExerciseHint}>
                    {t('workout.customExerciseButton')}
                  </ThemedText>
                </PressableScale>

                <ThemedText type="defaultSemiBold">{t('workout.libraryPickerTitle')}</ThemedText>
              </View>
            }
          />
        </SafeAreaView>
      </Modal>

      {/* Hamburger drawer: body-part filter for the library list. */}
      <Modal
        visible={filterMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterMenuVisible(false)}>
        <Pressable
          style={styles.filterOverlay}
          onPress={() => setFilterMenuVisible(false)}>
          <View
            style={[styles.filterSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {(['all', ...BODY_PART_IDS] as const).map((id) => {
              const selected = pickerFilter === id;
              return (
                <PressableScale
                  key={id}
                  testID={`picker-filter-${id}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setPickerFilter(id);
                    setFilterMenuVisible(false);
                  }}
                  style={[
                    styles.filterRow,
                    { backgroundColor: selected ? colors.accentMuted : 'transparent', borderColor: selected ? colors.accent : colors.border },
                  ]}>
                  <ThemedText style={[styles.filterRowText, { color: selected ? colors.accent : colors.text }]}>
                    {id === 'all' ? t('exerciseLibrary.filterAll') : t(`workout.bodyParts.${id}`)}
                  </ThemedText>
                  {selected ? <Ionicons name="checkmark" size={20} color={colors.accent} /> : null}
                </PressableScale>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* Custom exercise: all details filled in this separate sheet. */}
      <Modal
        visible={customExerciseVisible}
        animationType="slide"
        onRequestClose={() => setCustomExerciseVisible(false)}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
          <ModalHeader
            title={t('workout.customExerciseTitle')}
            closeTestID="close-custom-exercise-button"
            onClose={() => setCustomExerciseVisible(false)}
          />
          <ScrollView contentContainerStyle={styles.pickerList} keyboardShouldPersistTaps="handled">
            <TextInput
              testID="exercise-name-input"
              value={exerciseName}
              onChangeText={setExerciseName}
              placeholder={t('workout.exerciseNamePlaceholder')}
              placeholderTextColor={colors.secondaryText}
              autoFocus
              style={[styles.input, { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}
            />
            <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
              {t('workout.bodyPartLabel')}
            </ThemedText>
            <View style={styles.chipRow}>
              {BODY_PART_IDS.map((id) => {
                const selected = customBodyPart === id;
                return (
                  <PressableScale
                    key={id}
                    testID={`custom-body-part-${id}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setCustomBodyPart(id)}
                    style={[
                      styles.unitChip,
                      {
                        backgroundColor: selected ? colors.accent : colors.secondaryBackground,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}>
                    <ThemedText
                      style={[styles.unitChipText, { color: selected ? colors.onAccent : colors.text }]}>
                      {t(`workout.bodyParts.${id}`)}
                    </ThemedText>
                  </PressableScale>
                );
              })}
            </View>
            {errorKey ? (
              <ThemedText testID="workout-modal-error-text" style={[styles.errorText, { color: colors.danger }]}>
                {t(errorKey)}
              </ThemedText>
            ) : null}
            <PressableScale
              testID="add-exercise-button"
              accessibilityRole="button"
              onPress={handleAddCustomExercise}
              style={[styles.saveButton, { backgroundColor: colors.accent }]}>
              <ThemedText style={[styles.buttonText, { color: colors.onAccent }]}>
                {t('workout.addExerciseButton')}
              </ThemedText>
            </PressableScale>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal
        visible={finishVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setFinishVisible(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.finishOverlay}>
          <View
            style={[
              styles.finishSheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                paddingBottom: Math.max(20, insets.bottom + 12),
              },
            ]}>
            <ThemedText type="subtitle">{t('workout.finishTitle')}</ThemedText>
            <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
              {t('workout.finishNameLabel')}
            </ThemedText>
            <TextInput
              testID="finish-title-input"
              value={finishTitle}
              onChangeText={setFinishTitle}
              placeholder={t('workout.defaultSessionTitle')}
              placeholderTextColor={colors.secondaryText}
              maxLength={60}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={() => void confirmFinish()}
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
              ]}
            />
            <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
              {t('workout.finishNoteLabel')}
            </ThemedText>
            <TextInput
              testID="finish-note-input"
              value={finishNote}
              onChangeText={setFinishNote}
              placeholder={t('workout.finishNotePlaceholder')}
              placeholderTextColor={colors.secondaryText}
              maxLength={500}
              multiline
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.secondaryBackground, borderColor: colors.border },
              ]}
            />
            <PressableScale
              testID="finish-photo-button"
              accessibilityRole="button"
              accessibilityLabel={finishPhoto ? t('workout.changePhoto') : t('workout.addPhoto')}
              onPress={openPhotoMenu}
              style={[styles.restButton, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
              {finishPhoto ? (
                <Image
                  testID="finish-photo-thumb"
                  source={{ uri: finishPhoto }}
                  contentFit="cover"
                  style={styles.photoThumb}
                />
              ) : (
                <Ionicons name="camera-outline" size={20} color={colors.text} />
              )}
              <ThemedText style={styles.buttonText}>
                {finishPhoto ? t('workout.changePhoto') : t('workout.addPhoto')}
              </ThemedText>
            </PressableScale>
            {photoError ? (
              <ThemedText testID="finish-photo-error" style={[styles.errorText, { color: colors.danger }]}>
                {t('workout.photoPermissionDenied')}
              </ThemedText>
            ) : null}
            <View style={styles.inlineRow}>
              <PressableScale
                testID="cancel-finish-button"
                accessibilityRole="button"
                onPress={() => setFinishVisible(false)}
                style={[styles.finishButton, { borderColor: colors.border }]}>
                <ThemedText style={styles.buttonText}>{t('workout.cancelButton')}</ThemedText>
              </PressableScale>
              <PressableScale
                testID="confirm-finish-button"
                accessibilityRole="button"
                onPress={() => void confirmFinish()}
                style={[styles.finishButton, { backgroundColor: colors.accent, borderColor: colors.accent }]}>
                <ThemedText style={[styles.buttonText, { color: colors.onAccent }]}>
                  {t('workout.finishSave')}
                </ThemedText>
              </PressableScale>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={restPickerFor !== null}
        animationType="slide"
        onRequestClose={() => setRestPickerFor(null)}>
        <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
          <ModalHeader
            title={t('workout.restPickerTitle')}
            closeTestID="close-rest-picker-button"
            onClose={() => setRestPickerFor(null)}
          />
          <ScrollView contentContainerStyle={styles.pickerList}>
            {REST_OPTIONS_SECONDS.map((seconds) => (
              <PressableScale
                key={seconds}
                testID={`rest-option-${seconds}`}
                accessibilityRole="button"
                onPress={() => handleSelectRest(seconds)}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <ThemedText type="defaultSemiBold">
                  {seconds === 0 ? t('workout.restOff') : formatClock(seconds)}
                </ThemedText>
              </PressableScale>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <ThemedAlert
        visible={menu !== null}
        title={menu?.title ?? ''}
        message={menu?.message}
        buttons={menu?.buttons ?? []}
        onCancel={() => setMenu(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  scrollWithTimer: {
    paddingBottom: 120,
  },
  timerDock: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
  },
  stat: {
    gap: 2,
  },
  statsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  // One compact strip: numbers on the left, small body figure on the right.
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  photoThumb: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  restButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  centered: {
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  noteInput: {
    paddingVertical: 4,
    fontSize: 14,
  },
  setNumber: {
    width: 40,
  },
  setCell: {
    flex: 1,
    textAlign: 'center',
  },
  setCheck: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCenter: {
    flexDirection: 'row',
    gap: 8,
  },
  bottomButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  bigButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  bigButtonText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
    flexShrink: 1,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  smallInput: {
    width: 72,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    textAlign: 'center',
  },
  setInput: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  unitChip: {
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 7,
    justifyContent: 'center',
  },
  unitChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  primaryButton: {
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  banner: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  flexibleInput: {
    flex: 1,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 20,
  },
  pickerCloseButton: {
    borderRadius: 10,
    borderWidth: 1,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  silhouette: {
    alignSelf: 'center',
  },
  finishOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  finishSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  finishButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  exerciseName: {
    flex: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
  },
  pickerList: {
    padding: 20,
    paddingTop: 12,
    gap: 10,
  },
  squareButton: {
    borderRadius: 10,
    borderWidth: 1,
  },
  pickerListHeader: {
    gap: 14,
  },
  customExerciseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  customExerciseHint: {
    fontSize: 12,
    fontWeight: '500',
  },
  filterOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  filterSheet: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 8,
    gap: 4,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  planSection: {
    gap: 10,
  },
  planGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  planGroupTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  filterRowText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
