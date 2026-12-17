import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { PressableScale } from '@/components/PressableScale';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StagePlaceholderScreen } from '@/components/StagePlaceholderScreen';
import { ThemedText } from '@/components/ThemedText';
import { useTheme } from '@/contexts/ThemeContext';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { loadPreferences, savePreferences } from '@/lib/storage/preferencesStorage';
import { loadWeightUnitsState } from '@/lib/storage/unitsStorage';
import { loadWorkoutSessions } from '@/lib/storage/workoutsStorage';
import { calculateSessionVolumeKg, findWeightUnit, formatWeightValue, fromKg } from '@/lib/units/weightUnits';
import type { WeightUnitsState } from '@/types/workout';

type ProfileSection = 'progress' | 'friends';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  return parts.slice(0, 2).map((part) => part[0]!.toUpperCase()).join('');
}

/**
 * Instagram-like profile header: initials avatar, editable display name
 * (persisted offline), and training stats computed from local sessions.
 */
export default function ProfileScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [displayName, setDisplayName] = useState('');
  const [sessionCount, setSessionCount] = useState(0);
  const [totalVolumeKg, setTotalVolumeKg] = useState(0);
  const [unitsState, setUnitsState] = useState<WeightUnitsState>({
    selectedUnitId: 'kg',
    customUnits: [],
  });
  const [section, setSection] = useState<ProfileSection>('progress');

  useEffect(() => {
    let active = true;
    loadPreferences().then((preferences) => {
      // Display name loads once: refetching on focus could clobber mid-typing.
      if (active) setDisplayName(preferences.displayName);
    });
    return () => {
      active = false;
    };
  }, []);

  // Stats recompute on every focus (so a just-finished workout shows up) and
  // on pull-to-refresh (so a remote sync lands without leaving the tab).
  const reread = useCallback(async () => {
    const [sessions, units] = await Promise.all([loadWorkoutSessions(), loadWeightUnitsState()]);
    setSessionCount(sessions.length);
    setTotalVolumeKg(
      sessions.reduce((total, session) => total + calculateSessionVolumeKg(session), 0)
    );
    setUnitsState(units);
  }, []);
  useFocusEffect(
    useCallback(() => {
      void reread();
    }, [reread])
  );
  const refresh = usePullToRefresh(reread);

  const activeUnit = useMemo(
    () => findWeightUnit(unitsState.selectedUnitId, unitsState.customUnits),
    [unitsState.selectedUnitId, unitsState.customUnits]
  );

  const handleRename = async (name: string) => {
    setDisplayName(name);
    const next = await savePreferences({ displayName: name.trim() });
    setDisplayName(next.displayName);
  };

  const renderSectionChip = (id: ProfileSection, label: string) => {
    const selected = section === id;
    return (
      <PressableScale
        key={id}
        testID={`profile-section-${id}`}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => setSection(id)}
        style={[
          styles.sectionChip,
          {
            backgroundColor: selected ? colors.accent : colors.secondaryBackground,
            borderColor: selected ? colors.accent : colors.border,
          },
        ]}>
        <ThemedText
          style={[styles.sectionChipText, { color: selected ? colors.onAccent : colors.text }]}>
          {label}
        </ThemedText>
      </PressableScale>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl {...refresh} />}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.headerRow}>
            <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
              <ThemedText type="title" style={{ color: colors.onAccent }}>
                {getInitials(displayName)}
              </ThemedText>
            </View>
            <View style={styles.headerText}>
              <ThemedText type="title">
                {displayName.trim() || t('profile.namePlaceholder')}
              </ThemedText>
              <ThemedText style={{ color: colors.secondaryText }}>{t('profile.subtitle')}</ThemedText>
            </View>
            <PressableScale
              testID="profile-settings-button"
              accessibilityRole="button"
              accessibilityLabel={t('tabs.settings')}
              hitSlop={8}
              onPress={() => router.push('/settings')}
              style={styles.settingsButton}>
              <Ionicons name="settings-outline" size={24} color={colors.text} />
            </PressableScale>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <ThemedText type="defaultSemiBold" testID="profile-stat-workouts">
                {sessionCount}
              </ThemedText>
              <ThemedText style={[styles.statLabel, { color: colors.secondaryText }]}>
                {t('profile.statWorkouts')}
              </ThemedText>
            </View>
            <View style={styles.stat}>
              <ThemedText type="defaultSemiBold" testID="profile-stat-volume">
                {formatWeightValue(fromKg(totalVolumeKg, activeUnit))} {activeUnit.name}
              </ThemedText>
              <ThemedText style={[styles.statLabel, { color: colors.secondaryText }]}>
                {t('profile.statVolume')}
              </ThemedText>
            </View>
          </View>

          <ThemedText style={[styles.label, { color: colors.secondaryText }]}>
            {t('profile.displayNameLabel')}
          </ThemedText>
          <TextInput
            testID="profile-name-input"
            value={displayName}
            onChangeText={(name) => {
              void handleRename(name);
            }}
            placeholder={t('profile.namePlaceholder')}
            placeholderTextColor={colors.secondaryText}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
              },
            ]}
          />
        </View>

        <View style={styles.sectionRow}>
          {renderSectionChip('progress', t('tabs.progress'))}
          {renderSectionChip('friends', t('tabs.friends'))}
        </View>

        {section === 'progress' ? (
          <StagePlaceholderScreen
            title={t('progress.title')}
            subtitle={t('progress.subtitle')}
            description={t('progress.placeholderDescription')}
            stageBadge={t('common.stageBadge')}
            icon="stats-chart-outline"
            highlights={[t('progress.volumeCardTitle'), t('progress.recordsCardTitle')]}
          />
        ) : (
          <StagePlaceholderScreen
            title={t('friends.title')}
            subtitle={t('friends.subtitle')}
            description={t('friends.placeholderDescription')}
            stageBadge={t('common.stageBadge')}
            icon="people-outline"
            highlights={[t('friends.offlineNotice')]}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  settingsButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 24,
  },
  stat: {
    gap: 2,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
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
  sectionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  sectionChip: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  sectionChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
