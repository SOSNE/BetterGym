import React from 'react';
import { Text } from 'react-native';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import { router } from 'expo-router';

import ProfileScreen from '@/app/(tabs)/profile';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';
import { loadPreferences, resetPreferences } from '@/lib/storage/preferencesStorage';
import { resetWeightUnitsState } from '@/lib/storage/unitsStorage';
import { resetWorkoutSessions, saveWorkoutSession } from '@/lib/storage/workoutsStorage';

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'pl' }]),
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => {}),
  deleteItemAsync: jest.fn(async () => {}),
}));

jest.mock('@expo/vector-icons/Ionicons', () => {
  const ReactActual = require('react');
  return function MockIonicons(props: Record<string, unknown>) {
    return ReactActual.createElement('Ionicons', props);
  };
});

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = require('react');
  return {
    SafeAreaView: ({ children, style }: { children: React.ReactNode; style?: unknown }) =>
      ReactActual.createElement('View', { style }, children),
  };
});

jest.mock('expo-router', () => {
  const ReactActual = require('react');
  return {
    router: { push: jest.fn() },
    // Behaves like the real hook: the callback runs as an effect, not during
    // every render (ProfileScreen's stats reload would otherwise loop).
    useFocusEffect: (cb: () => () => void) => {
      ReactActual.useEffect(() => cb(), []);
    },
  };
});

jest.setTimeout(15000);

describe('ProfileScreen', () => {
  beforeEach(async () => {
    await initI18n();
    await act(async () => {
      await i18n.changeLanguage('pl');
    });
    await resetPreferences();
    await resetWorkoutSessions();
    await resetWeightUnitsState();
  });

  const renderScreen = async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
            <ProfileScreen />
          </AppThemeProvider>
        </I18nextProvider>
      );
      await Promise.resolve();
    });
    return tree;
  };

  it('opens settings from the gear button', async () => {
    const tree = await renderScreen();
    await act(async () => {
      tree.root.findByProps({ testID: 'profile-settings-button' }).props.onPress();
    });
    expect(router.push).toHaveBeenCalledWith('/settings');
    await act(async () => {
      tree.unmount();
    });
  });

  it('shows workout count and total volume from saved local sessions', async () => {
    const now = new Date().toISOString();
    await saveWorkoutSession({
      id: 'workout-1',
      title: 'Push A',
      bodyParts: ['chest'],
      exercises: [
        {
          id: 'ex-1',
          name: 'Wyciskanie',
          bodyPart: 'chest',
          restSeconds: 90,
          sets: [{ id: 'set-1', weightKg: 100, reps: 5, completed: true }],
        },
      ],
      visibility: 'private',
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });

    const tree = await renderScreen();
    try {
      const workoutsStat = tree.root.findByProps({ testID: 'profile-stat-workouts' });
      expect(instanceText(workoutsStat.children)).toBe('1');
      expect(
        instanceText(tree.root.findByProps({ testID: 'profile-stat-volume' }).children)
      ).toContain('500');
      expect(tree.root.findAllByProps({ testID: 'volume-chart' }).length).toBeGreaterThan(0);
      expect(tree.root.findAllByProps({ testID: 'progress-pr-wyciskanie' }).length).toBeGreaterThan(0);
    } finally {
      tree.unmount();
    }
  });

  it('persists the display name locally and shows initials in the avatar', async () => {
    const tree = await renderScreen();
    try {
      await act(async () => {
        tree.root.findByProps({ testID: 'profile-name-input' }).props.onChangeText('Kacper S');
        await Promise.resolve();
      });

      const prefs = await loadPreferences();
      expect(prefs.displayName).toBe('Kacper S');

      const avatarTexts = tree.root
        .findAllByType(Text)
        .map((n) => instanceText(n.children));
      expect(avatarTexts).toContain('KS');
    } finally {
      tree.unmount();
    }
  });

  it('switches between the Progress and Friends sections', async () => {
    const tree = await renderScreen();
    try {
      expect(collectText(tree.toJSON())).toContain('Postępy');
      await act(async () => {
        tree.root.findByProps({ testID: 'profile-section-friends' }).props.onPress();
      });
      const text = collectText(tree.toJSON());
      expect(text).toContain('Znajomi');
      expect(text).toContain('Funkcje społecznościowe');
    } finally {
      tree.unmount();
    }
  });
});

function instanceText(node: unknown): string {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(instanceText).join(' ');
  return instanceText((node as { children?: unknown }).children ?? []);
}

function collectText(node: renderer.ReactTestRendererJSON | renderer.ReactTestRendererJSON[] | null): string {
  if (!node) return '';
  if (Array.isArray(node)) return node.map(collectText).join(' ');
  if (typeof node === 'string') return node;
  return (node.children ?? [])
    .map((child) => (typeof child === 'string' ? child : collectText(child)))
    .join(' ');
}
