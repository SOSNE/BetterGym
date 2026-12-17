import { router } from 'expo-router';
import React, { useEffect } from 'react';
import renderer, { act } from 'react-test-renderer';

import { ActiveWorkoutBar } from '@/components/ActiveWorkoutBar';
import { ActiveWorkoutProvider, useActiveWorkout } from '@/contexts/ActiveWorkoutContext';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k }) }));

const captured = {} as { setWorkout: ReturnType<typeof useActiveWorkout>['setWorkout'] };
const Capture = () => {
  const { setWorkout } = useActiveWorkout();
  useEffect(() => {
    captured.setWorkout = setWorkout;
  }, [setWorkout]);
  return null;
};
const setWorkout = (w: { active: boolean; title: string }) => captured.setWorkout(w);

describe('ActiveWorkoutBar', () => {
  const render = async (route: string) => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <ActiveWorkoutProvider>
          <Capture />
          <ActiveWorkoutBar currentRoute={route} />
        </ActiveWorkoutProvider>
      );
    });
    return tree;
  };
  const hasBar = (tree: renderer.ReactTestRenderer) =>
    tree.root.findAllByProps({ testID: 'active-workout-bar' }).length > 0;

  it('shows only for a running workout away from the Workout tab and navigates back to it', async () => {
    const tree = await render('index');
    expect(hasBar(tree)).toBe(false);

    await act(async () => setWorkout({ active: true, title: 'Push' }));
    expect(hasBar(tree)).toBe(true);

    await act(async () => {
      tree.root.findAllByProps({ testID: 'active-workout-bar' })[0].props.onPress();
    });
    expect(router.navigate).toHaveBeenCalledWith('/workout');

    await act(async () => setWorkout({ active: false, title: '' }));
    expect(hasBar(tree)).toBe(false);
    await act(async () => tree.unmount());
  });

  it('is hidden on the Workout tab', async () => {
    const tree = await render('workout');
    await act(async () => setWorkout({ active: true, title: 'Push' }));
    expect(hasBar(tree)).toBe(false);
    await act(async () => tree.unmount());
  });
});
