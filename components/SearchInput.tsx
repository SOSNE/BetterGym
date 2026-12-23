import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/contexts/ThemeContext';

/**
 * Search field with an icon — visually distinct from the filter chips and
 * cards around it. Typing filters the list live (no submit button).
 */
export function SearchInput({
  testID,
  value,
  onChangeText,
  placeholder,
  compact = false,
  style,
}: {
  testID: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  /** Smaller variant for tight toolbars (e.g. the workout picker header). */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.row,
        compact ? styles.rowCompact : null,
        style,
        { backgroundColor: colors.secondaryBackground, borderColor: colors.accentMuted },
      ]}>
      <Ionicons name="search" size={compact ? 15 : 18} color={colors.accent} />
      <TextInput
        testID={testID}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.secondaryText}
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, compact ? styles.inputCompact : null, { color: colors.text }]}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={placeholder}
          onPress={() => onChangeText('')}
          hitSlop={12}>
          <Ionicons name="close" size={compact ? 16 : 18} color={colors.secondaryText} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  rowCompact: {
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 44,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  inputCompact: {
    fontSize: 13,
  },
});
