import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/PressableScale';
import { ThemedAlert, type ThemedAlertButton } from '@/components/ThemedAlert';
import { ThemedText } from '@/components/ThemedText';
import { useTheme } from '@/contexts/ThemeContext';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { deleteRemoteSession } from '@/lib/sync/workoutSync';
import { loadWeightUnitsState } from '@/lib/storage/unitsStorage';
import { deleteWorkoutSession, loadWorkoutSessions } from '@/lib/storage/workoutsStorage';
import {
  calculateSessionVolumeKg,
  findWeightUnit,
  formatWeightValue,
  fromKg,
} from '@/lib/units/weightUnits';
import type { WeightUnitsState, WorkoutSession } from '@/types/workout';

/**
 * Instagram-like pager for an expanded session: the photo comes first,
 * swiping right reveals the exercise breakdown. Sessions without a photo
 * render the breakdown directly, with no pager and no empty pages.
 */
function SessionPager({ session, children }: { session: WorkoutSession; children: React.ReactNode }) {
  const { colors } = useTheme();
  const [page, setPage] = useState(0);
  const [width, setWidth] = useState(0);

  if (!session.photoUrl) return <>{children}</>;

  return (
    <View>
      <ScrollView
        testID="history-pager"
        horizontal
        snapToInterval={width}
        snapToAlignment="start"
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        onScroll={(event) =>
          setPage(Math.round(event.nativeEvent.contentOffset.x / Math.max(1, width)))
        }>
        <View style={{ width }}>
          <Image
            testID="history-photo"
            source={{ uri: session.photoUrl }}
            contentFit="cover"
            style={styles.photo}
          />
        </View>
        <View style={[styles.page, { width }]}>{children}</View>
      </ScrollView>
      <View style={styles.dots}>
        {[0, 1].map((index) => (
          <View
            key={index}
            testID={`history-dot-${index}`}
            style={[styles.dot, { backgroundColor: page === index ? colors.accent : colors.border }]}
          />
        ))}
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  // Deep link from Pulpit: ?session=<id> opens that session already expanded.
  const { session: sessionParam } = useLocalSearchParams<{ session?: string }>();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(sessionParam ?? null);
  const [unitsState, setUnitsState] = useState<WeightUnitsState>({
    selectedUnitId: 'kg',
    customUnits: [],
  });
  // ThemedAlert sheet config (delete confirmation).
  const [menu, setMenu] = useState<{ title: string; message?: string; buttons: ThemedAlertButton[] } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([loadWorkoutSessions(), loadWeightUnitsState()]).then(([loaded, units]) => {
      if (active) {
        setSessions(loaded);
        setUnitsState(units);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const unit = useMemo(
    () => findWeightUnit(unitsState.selectedUnitId, unitsState.customUnits),
    [unitsState]
  );
  const unitLabel = unit.isPreset ? t(`settings.unitPresets.${unit.id}`) : unit.name;
  const weight = (kg: number) => `${formatWeightValue(fromKg(kg, unit))} ${unitLabel}`;

  const reload = () => {
    void loadWorkoutSessions().then(setSessions);
  };

  // Pull-to-refresh: merge remote sessions, then reread storage.
  const refresh = usePullToRefresh(async () => setSessions(await loadWorkoutSessions()));

  const handleEdit = (session: WorkoutSession) => {
    // The Workout tab reopens this session for editing (same id reused on
    // save). The id travels as a route param: unlike in-memory state it
    // survives tab switches and remounts, so it cannot be lost on the way.
    // navigate (not push): switches to the existing tab instance instead of
    // stacking a second workout route on top of History.
    router.navigate({ pathname: '/workout', params: { edit: session.id } });
  };

  const handleDelete = (session: WorkoutSession) =>
    setMenu({
      title: t('history.deleteConfirmTitle'),
      message: session.title,
      buttons: [
        {
          label: t('history.deleteButton'),
          style: 'destructive',
          onPress: () => {
            void deleteWorkoutSession(session.id);
            void deleteRemoteSession(session.id); // so a later pull cannot resurrect it
            setExpandedId((current) => (current === session.id ? null : current));
            reload();
          },
        },
        { label: t('workout.cancelButton') },
      ],
    });

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl {...refresh} />}>
        <ThemedText type="title">{t('history.title')}</ThemedText>
        {sessions.length === 0 ? (
          <ThemedText testID="history-empty" style={{ color: colors.secondaryText }}>
            {t('history.empty')}
          </ThemedText>
        ) : (
          sessions.map((session) => {
            const open = expandedId === session.id;
            return (
              <View
                key={session.id}
                testID={`history-session-${session.id}`}
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <PressableScale
                  testID={`history-toggle-${session.id}`}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                  onPress={() => setExpandedId(open ? null : session.id)}
                  style={styles.cardHeader}>
                  <View style={styles.flex}>
                    <ThemedText type="defaultSemiBold">{session.title}</ThemedText>
                    <ThemedText style={[styles.muted, { color: colors.secondaryText }]}>
                      {session.startedAt.slice(0, 10)} ·{' '}
                      {t('home.sessionExercisesCount', { count: session.exercises.length })} ·{' '}
                      {weight(calculateSessionVolumeKg(session))}
                    </ThemedText>
                  </View>
                  <Ionicons
                    name={open ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color={colors.secondaryText}
                  />
                </PressableScale>
                {open ? (
                  <>
                    <View style={styles.actionRow}>
                      <PressableScale
                        testID={`history-edit-${session.id}`}
                        accessibilityRole="button"
                        onPress={() => handleEdit(session)}
                        style={[styles.actionButton, { borderColor: colors.accent }]}>
                        <ThemedText style={[styles.actionText, { color: colors.accent }]}>
                          {t('history.editButton')}
                        </ThemedText>
                      </PressableScale>
                      <PressableScale
                        testID={`history-delete-${session.id}`}
                        accessibilityRole="button"
                        onPress={() => handleDelete(session)}
                        style={[styles.actionButton, { borderColor: colors.danger }]}>
                        <ThemedText style={[styles.actionText, { color: colors.danger }]}>
                          {t('history.deleteButton')}
                        </ThemedText>
                      </PressableScale>
                    </View>
                    <SessionPager session={session}>
                    {session.note ? (
                      <ThemedText style={[styles.muted, { color: colors.secondaryText }]}>
                        {session.note}
                      </ThemedText>
                    ) : null}
                    {session.exercises.map((exercise) => (
                      <View key={exercise.id} style={styles.exercise}>
                        <ThemedText type="defaultSemiBold">{exercise.name}</ThemedText>
                        {exercise.note ? (
                          <ThemedText style={[styles.muted, { color: colors.secondaryText }]}>
                            {exercise.note}
                          </ThemedText>
                        ) : null}
                        {exercise.sets
                          .filter((set) => set.completed)
                          .map((set, index) => (
                            <ThemedText key={set.id} style={styles.setLine}>
                              {`${index + 1}.  ${weight(set.weightKg)} × ${set.reps}`}
                              {set.rpe !== undefined ? `  ·  ${t('history.rpe')} ${set.rpe}` : ''}
                            </ThemedText>
                          ))}
                      </View>
                    ))}
                    </SessionPager>
                  </>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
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
  safeArea: { flex: 1 },
  content: { padding: 20, gap: 12 },
  flex: { flex: 1 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  muted: { fontSize: 13 },
  exercise: { gap: 4 },
  setLine: { fontSize: 14 },
  actionRow: { flexDirection: 'row', gap: 8 },
  photo: { height: 280, borderRadius: 10 },
  page: { gap: 10 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', paddingTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  actionButton: {
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  actionText: { fontSize: 14, fontWeight: '600' },
});
