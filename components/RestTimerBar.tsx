import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { PressableScale } from '@/components/PressableScale';

import { ThemedText } from '@/components/ThemedText';
import { useTheme } from '@/contexts/ThemeContext';
import { formatClock } from '@/lib/timer/restTimer';

export interface RestTimerBarProps {
  endsAt: number;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
  onFinish: () => void;
}

/** Fixed bottom bar; the parent positions it so scrolling never covers it. */
export function RestTimerBar({ endsAt, onAdjust, onSkip, onFinish }: RestTimerBarProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (remaining === 0) onFinish();
  }, [remaining, onFinish]);

  const action = (testID: string, label: string, onPress: () => void) => (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.action, { backgroundColor: colors.secondaryBackground, borderColor: colors.border }]}>
      <ThemedText style={styles.actionText}>{label}</ThemedText>
    </PressableScale>
  );

  return (
    <View
      testID="rest-timer-bar"
      style={[styles.bar, { backgroundColor: colors.card, borderColor: colors.accent }]}>
      <View>
        <ThemedText style={[styles.title, { color: colors.secondaryText }]}>{t('workout.timerTitle')}</ThemedText>
        <ThemedText testID="rest-timer-remaining" style={[styles.time, { color: colors.accent }]}>
          {formatClock(remaining)}
        </ThemedText>
      </View>
      <View style={styles.actions}>
        {action('rest-timer-minus', t('workout.timerMinus'), () => onAdjust(-15))}
        {action('rest-timer-plus', t('workout.timerPlus'), () => onAdjust(15))}
        {action('rest-timer-skip', t('workout.timerSkip'), onSkip)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: { fontSize: 12, fontWeight: '600' },
  time: { fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', gap: 8 },
  action: {
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  actionText: { fontSize: 14, fontWeight: '600' },
});
