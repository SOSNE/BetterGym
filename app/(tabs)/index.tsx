import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/PressableScale';
import { BodyPartSelector } from '@/components/BodyPartSelector';
import { ThemedText } from '@/components/ThemedText';
import { useTheme } from '@/contexts/ThemeContext';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { loadWeightUnitsState } from '@/lib/storage/unitsStorage';
import { loadWorkoutSessions } from '@/lib/storage/workoutsStorage';
import {
  calculateSessionVolumeKg,
  findWeightUnit,
  formatWeightValue,
  fromKg,
} from '@/lib/units/weightUnits';
import type { WeightUnitsState, WorkoutSession } from '@/types/workout';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [unitsState, setUnitsState] = useState<WeightUnitsState>({
    selectedUnitId: 'kg',
    customUnits: [],
  });

  // Only the newest session belongs here; the full list lives in History.
  const reread = useCallback(async () => {
    const [loadedSessions, loadedUnits] = await Promise.all([
      loadWorkoutSessions(),
      loadWeightUnitsState(),
    ]);
    setSessions(loadedSessions.slice(0, 1));
    setUnitsState(loadedUnits);
  }, []);

  // Rechecked on every focus so a just-finished workout shows up immediately,
  // and on pull-to-refresh so a remote sync lands without leaving the tab.
  useFocusEffect(
    useCallback(() => {
      void reread();
    }, [reread])
  );
  const refresh = usePullToRefresh(reread);

  const activeUnit = useMemo(
    () => findWeightUnit(unitsState.selectedUnitId, unitsState.customUnits),
    [unitsState]
  );
  const unitLabel = activeUnit.isPreset ? t(`settings.unitPresets.${activeUnit.id}`) : activeUnit.name;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl {...refresh} />}>
        <View style={styles.headerRow}>
          <ThemedText type="title">{t('home.title')}</ThemedText>
          <View style={[styles.badge, { backgroundColor: colors.accentMuted }]}>
            <ThemedText style={[styles.badgeText, { color: colors.accent }]}>
              {t('common.offlineReady')}
            </ThemedText>
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.secondaryBackground, borderColor: colors.border },
          ]}>
          <ThemedText type="defaultSemiBold">{t('home.friendsActivityTitle')}</ThemedText>
          <ThemedText style={[styles.mutedBody, { color: colors.secondaryText }]}>
            {t('home.friendsActivityPlaceholder')}
          </ThemedText>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <View style={styles.headerRow}>
            <ThemedText type="defaultSemiBold">{t('home.recentSessionsTitle')}</ThemedText>
            <PressableScale
              testID="open-history-button"
              accessibilityRole="button"
              onPress={() => router.push('/history')}
              style={[styles.badge, { backgroundColor: colors.accentMuted }]}>
              <ThemedText style={[styles.badgeText, { color: colors.accent }]}>
                {t('home.historyButton')}
              </ThemedText>
            </PressableScale>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.accent }]} />
          {sessions.length === 0 ? (
            <ThemedText style={[styles.mutedBody, { color: colors.secondaryText }]}>
              {t('home.recentSessionsEmpty')}
            </ThemedText>
          ) : (
            sessions.map((session) => {
              const volumeKg = calculateSessionVolumeKg(session);
              const converted = formatWeightValue(fromKg(volumeKg, activeUnit));
              return (
                <PressableScale
                  key={session.id}
                  testID={`recent-session-${session.id}`}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({ pathname: '/history', params: { session: session.id } })
                  }
                  style={[
                    styles.sessionItem,
                    { backgroundColor: colors.secondaryBackground, borderColor: colors.border },
                  ]}>
                  <View style={styles.headerRow}>
                    <ThemedText type="defaultSemiBold">{session.title}</ThemedText>
                    <ThemedText style={[styles.badgeText, { color: colors.accent }]}>
                      {`${converted} ${unitLabel}`}
                    </ThemedText>
                  </View>
                  <ThemedText style={[styles.mutedBody, { color: colors.secondaryText }]}>
                    {session.startedAt.slice(0, 10)} ·{' '}
                    {t('home.sessionExercisesCount', { count: session.exercises.length })}
                  </ThemedText>
                  {session.bodyParts.length > 0 ? (
                    <BodyPartSelector selected={session.bodyParts} readonly />
                  ) : null}
                </PressableScale>
              );
            })
          )}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <ThemedText type="defaultSemiBold">{t('home.quickStartTitle')}</ThemedText>
          <ThemedText style={[styles.mutedBody, { color: colors.secondaryText }]}>
            {t('home.quickStartHint')}
          </ThemedText>
        </View>
      </ScrollView>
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
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  divider: {
    width: '40%',
    height: 2,
    borderRadius: 999,
  },
  mutedBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  sessionItem: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
});
