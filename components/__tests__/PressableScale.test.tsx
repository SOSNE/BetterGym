import React from 'react';
import { Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { PressableScale } from '@/components/PressableScale';

describe('PressableScale', () => {
  it('forwards onPress and press events', async () => {
    const onPress = jest.fn();
    const onPressIn = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <PressableScale testID="btn" onPress={onPress} onPressIn={onPressIn}>
          <Text>go</Text>
        </PressableScale>
      );
    });
    try {
      const btn = tree.root.findByProps({ testID: 'btn' });
      await act(async () => {
        btn.props.onPress();
        btn.props.onPressIn({});
      });
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(onPressIn).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });
});
