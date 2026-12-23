import React from 'react';
import renderer, { act } from 'react-test-renderer';

import { ThemedAlert, type ThemedAlertButton } from '@/components/ThemedAlert';
import { AppThemeProvider } from '@/contexts/ThemeContext';

jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const render = async (buttons: ThemedAlertButton[], initialVisible = true) => {
  const onPress = jest.fn();
  const onCancel = jest.fn();
  let tree!: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <AppThemeProvider skipInitialLoad initialThemeMode="light">
        <ThemedAlert
          visible={initialVisible}
          title="Usuń sesję"
          message="Tej operacji nie można cofnąć."
          buttons={buttons.map((b) => ({ ...b, onPress: b.onPress ?? onPress }))}
          onCancel={onCancel}
        />
      </AppThemeProvider>
    );
  });
  return { tree, onPress, onCancel };
};

describe('ThemedAlert', () => {
  it('renders title, message and buttons; a button closes and runs its action', async () => {
    const { tree, onPress, onCancel } = await render([
      { label: 'Usuń', style: 'destructive' },
      { label: 'Anuluj' },
    ]);

    const buttons = tree.root.findAllByProps({ testID: 'themed-alert-button-0' });
    expect(buttons.length).toBeGreaterThan(0); // testID propagates into the pressable tree
    const roles = tree.root
      .findAll((n) => typeof n.props.testID === 'string' && n.props.testID.startsWith('themed-alert-button-'))
      .map((n) => n.props.accessibilityRole);
    expect(new Set(roles)).toEqual(new Set(['button']));

    await act(async () => {
      buttons[0].props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1); // destructive action ran
    expect(onCancel).toHaveBeenCalledTimes(1); // and the sheet closed
  });

  it('renders nothing when hidden', async () => {
    const { tree } = await render([{ label: 'OK' }], false);
    expect(tree.root.findAllByProps({ testID: 'themed-alert-button-0' })).toHaveLength(0);
  });
});