import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';

import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { useActiveWorkout } from '@/contexts/ActiveWorkoutContext';
import { useTheme } from '@/contexts/ThemeContext';

/** Shown above the tab bar while a workout runs and the Workout tab is not focused. */
export function ActiveWorkoutBar({ currentRoute, bottomOffset = 0 }: { currentRoute: string; bottomOffset?: number }) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { active, title } = useActiveWorkout();

  if (!active || currentRoute === 'workout') {
    return null;
  }

  return (
    <PressableScale
      testID="active-workout-bar"
      accessibilityRole="button"
      accessibilityLabel={t('workout.activeBarLabel')}
      onPress={() => router.navigate('/workout')}
      style={[
        styles.bar,
        { backgroundColor: colors.accent, borderTopColor: colors.border, bottom: bottomOffset },
      ]}>
      <Ionicons name="barbell" size={20} color={colors.onAccent} />
      <ThemedText numberOfLines={1} style={[styles.text, { color: colors.onAccent }]}>
        {title.trim() || t('workout.activeBarLabel')}
      </ThemedText>
      <Ionicons name="chevron-up" size={20} color={colors.onAccent} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    height: 48,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  text: {
    flex: 1,
    fontWeight: '600',
  },
});
