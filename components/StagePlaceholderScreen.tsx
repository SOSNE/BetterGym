import Ionicons from '@expo/vector-icons/Ionicons';
import React, { type ComponentProps } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { useTheme } from '@/contexts/ThemeContext';

export interface StagePlaceholderScreenProps {
  title: string;
  subtitle: string;
  description: string;
  stageBadge: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  highlights: string[];
  /** Render directly inside a parent ScrollView without nested safe area/padding. */
  embedded?: boolean;
}

/**
 * Shared mobile-safe layout for tabs whose domain workflows arrive in Stages 2–4.
 */
export function StagePlaceholderScreen({
  title,
  subtitle,
  description,
  stageBadge,
  icon,
  highlights,
  embedded = false,
}: StagePlaceholderScreenProps) {
  const { colors } = useTheme();

  const body = (
    <>
      <View style={styles.headerRow}>
        <View style={[styles.iconBadge, { backgroundColor: colors.accentMuted }]}>
          <Ionicons name={icon} size={24} color={colors.accent} />
        </View>
        <View style={styles.headerText}>
          <ThemedText type="title">{title}</ThemedText>
          <ThemedText style={{ color: colors.secondaryText }}>{subtitle}</ThemedText>
        </View>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}>
        <View style={[styles.pill, { backgroundColor: colors.accentMuted }]}>
          <ThemedText style={[styles.pillText, { color: colors.accent }]}>
            {stageBadge}
          </ThemedText>
        </View>
        <ThemedText style={[styles.description, { color: colors.text }]}>
          {description}
        </ThemedText>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.secondaryBackground, borderColor: colors.border },
        ]}>
        {highlights.map((item) => (
          <View key={item} style={styles.highlightRow}>
            <View style={[styles.dot, { backgroundColor: colors.accent }]} />
            <ThemedText style={[styles.highlightText, { color: colors.text }]}>
              {item}
            </ThemedText>
          </View>
        ))}
      </View>
    </>
  );

  if (embedded) {
    return <View style={styles.embeddedContent}>{body}</View>;
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>{body}</ScrollView>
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
  embeddedContent: {
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  highlightText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
