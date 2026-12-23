import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { PressableScale } from '@/components/PressableScale';

import { ThemedText } from '@/components/ThemedText';
import { useTheme } from '@/contexts/ThemeContext';
import { BODY_PART_IDS, type BodyPartId } from '@/types/workout';

export interface BodyPartSelectorProps {
  selected: readonly BodyPartId[];
  onToggle?: (bodyPart: BodyPartId) => void;
  readonly?: boolean;
}

/**
 * Muted, high-contrast muscle group selector/indicator using active theme accent tokens.
 */
export function BodyPartSelector({
  selected,
  onToggle,
  readonly = false,
}: BodyPartSelectorProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const items = readonly ? BODY_PART_IDS.filter((id) => selected.includes(id)) : BODY_PART_IDS;

  return (
    <View style={styles.grid}>
      {items.map((id) => {
        const isSelected = selected.includes(id);
        const containerStyle = [
          styles.chip,
          !readonly && onToggle ? styles.chipInteractive : null,
          {
            backgroundColor: isSelected ? colors.accent : colors.secondaryBackground,
            borderColor: isSelected ? colors.accent : colors.border,
          },
        ];

        const content = (
          <>
            <View
              style={[
                styles.dot,
                { backgroundColor: isSelected ? colors.onAccent : colors.secondaryText },
              ]}
            />
            <ThemedText
              style={[
                styles.chipText,
                { color: isSelected ? colors.onAccent : colors.text },
              ]}>
              {t(`workout.bodyParts.${id}`)}
            </ThemedText>
          </>
        );

        if (readonly || !onToggle) {
          return (
            <View key={id} testID={`body-part-badge-${id}`} style={containerStyle}>
              {content}
            </View>
          );
        }

        return (
          <PressableScale
            key={id}
            testID={`body-part-${id}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onToggle(id)}
            style={containerStyle}>
            {content}
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipInteractive: {
    minHeight: 44,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
