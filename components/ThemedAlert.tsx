import React from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';

import { PressableScale } from '@/components/PressableScale';
import { ThemedText } from '@/components/ThemedText';
import { useTheme } from '@/contexts/ThemeContext';

export interface ThemedAlertButton {
  label: string;
  onPress?: () => void;
  style?: 'default' | 'destructive';
}

/**
 * In-app replacement for the system `Alert.alert`: a themed bottom sheet
 * with an entrance animation, so confirmations and action menus match the app.
 */
export function ThemedAlert({
  visible,
  title,
  message,
  buttons,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message?: string;
  buttons: ThemedAlertButton[];
  /** Closes the sheet without running any button action. */
  onCancel: () => void;
}) {
  const { colors } = useTheme();
  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.overlay} onPress={onCancel} accessibilityLabel={title}>
        <Animated.View
          entering={SlideInDown.duration(250)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ThemedText type="defaultSemiBold" style={styles.title}>
            {title}
          </ThemedText>
          {message ? (
            <ThemedText style={[styles.message, { color: colors.secondaryText }]}>{message}</ThemedText>
          ) : null}
          {buttons.map((button, index) => (
            <PressableScale
              key={button.label}
              testID={`themed-alert-button-${index}`}
              accessibilityRole="button"
              onPress={() => {
                onCancel();
                button.onPress?.();
              }}
              pressedBackgroundColor={colors.secondaryBackground}
              style={[styles.button, { borderColor: colors.border }]}>
              <ThemedText
                style={[
                  styles.buttonText,
                  { color: button.style === 'destructive' ? colors.danger : colors.text },
                ]}>
                {button.label}
              </ThemedText>
            </PressableScale>
          ))}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    padding: 20,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  title: {
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
  },
  button: {
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});