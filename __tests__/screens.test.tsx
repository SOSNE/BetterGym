import React from 'react';
import { router } from 'expo-router';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import HomeScreen from '@/app/(tabs)/index';
import ProfileScreen from '@/app/(tabs)/profile';
import SettingsScreen from '@/app/settings';
import WorkoutScreen from '@/app/(tabs)/workout';
import NotFoundScreen from '@/app/+not-found';
import { AccentPresets, BaseColors } from '@/constants/Colors';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';
import { loadPreferences } from '@/lib/storage/preferencesStorage';
import { loadWeightUnitsState, resetWeightUnitsState } from '@/lib/storage/unitsStorage';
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

jest.mock('expo-router', () => {
  const ReactActual = require('react');
  return {
    Link: ({ children }: { children: React.ReactNode }) =>
      ReactActual.createElement('Text', null, children),
    router: {
      push: jest.fn(),
      navigate: jest.fn(),
      setParams: jest.fn(),
    },
    useLocalSearchParams: jest.fn(() => ({})),
    // Behaves like the real hook: the callback runs as an effect, not during
    // every render (HomeScreen's reload would otherwise loop on setState).
    useFocusEffect: (cb: () => () => void) => {
      ReactActual.useEffect(() => cb(), []);
    },
    Stack: {
      Screen: () => null,
    },
  };
});

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = require('react');
  return {
    SafeAreaView: ({ children, style }: { children: React.ReactNode; style?: unknown }) =>
      ReactActual.createElement('View', { style }, children),
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

function collectText(
  node: renderer.ReactTestRendererJSON | renderer.ReactTestRendererJSON[] | null
): string {
  if (!node) return '';
  if (Array.isArray(node)) {
    return node.map(collectText).join(' ');
  }
  if (typeof node === 'string') return node;
  return (node.children ?? [])
    .map((child) => (typeof child === 'string' ? child : collectText(child)))
    .join(' ');
}

function renderWithProviders(ui: React.ReactElement) {
  return renderer.create(
    <I18nextProvider i18n={i18n}>
      <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
        {ui}
      </AppThemeProvider>
    </I18nextProvider>
  );
}

jest.setTimeout(15000);

describe('Stage 1 screens localization and theme controls', () => {
  beforeEach(async () => {
    await initI18n();
    await act(async () => {
      await i18n.changeLanguage('pl');
    });
    await resetWorkoutSessions();
    await resetWeightUnitsState();
  });

  it('renders Home, Workout, Profile, and NotFound screens with Polish i18n strings', async () => {
    const trees: renderer.ReactTestRenderer[] = [];

    const renderScreen = async (element: React.ReactElement) => {
      let tree!: renderer.ReactTestRenderer;
      await act(async () => {
        tree = renderWithProviders(element);
      });
      trees.push(tree);
      return tree;
    };

    try {
      const homeTree = await renderScreen(<HomeScreen />);
      const workoutTree = await renderScreen(<WorkoutScreen />);
      const profileTree = await renderScreen(<ProfileScreen />);
      const notFoundTree = await renderScreen(<NotFoundScreen />);

      const homeText = collectText(homeTree.toJSON());
      expect(homeText).toContain('Aktywność znajomych');
      expect(homeText).toContain('Ostatnia sesja treningowa');
      expect(homeText).not.toContain('Friends sliding menu');
      expect(homeText).not.toContain('Previous Gym sessions:');

      expect(collectText(workoutTree.toJSON())).toContain('Trening');
      expect(collectText(profileTree.toJSON())).toContain('Nazwa wyświetlana');
      expect(collectText(notFoundTree.toJSON())).toContain('Wróć na Pulpit');
    } finally {
      await act(async () => {
        trees.forEach((tree) => tree.unmount());
      });
    }
  });

  it('allows switching theme mode, muted accent, and language in SettingsScreen without #ff0000', async () => {
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithProviders(<SettingsScreen />);
    });

    try {
      const jsonBefore = JSON.stringify(tree.toJSON());
      expect(jsonBefore).not.toContain('#ff0000');
      expect(collectText(tree.toJSON())).toContain('Ustawienia');

      const root = tree.root;

      await act(async () => {
        root.findByProps({ testID: 'theme-mode-dark' }).props.onPress();
        root.findByProps({ testID: 'accent-slate' }).props.onPress();
        await Promise.resolve();
      });

      const jsonDark = JSON.stringify(tree.toJSON());
      expect(jsonDark).toContain(BaseColors.dark.background);
      expect(jsonDark).toContain(AccentPresets.slate.dark.primary);

      await act(async () => {
        root.findByProps({ testID: 'language-en' }).props.onPress();
        await Promise.resolve();
      });

      expect(collectText(tree.toJSON())).toContain('Settings');
      expect(collectText(tree.toJSON())).toContain('Accent color');

      const persisted = await loadPreferences();
      expect(persisted.themeMode).toBe('dark');
      expect(persisted.accentId).toBe('slate');
      expect(persisted.language).toBe('en');

      await act(async () => {
        root.findByProps({ testID: 'custom-unit-name-input' }).props.onChangeText('Kettlebell');
        root.findByProps({ testID: 'custom-unit-mass-input' }).props.onChangeText('16');
      });

      await act(async () => {
        root.findByProps({ testID: 'add-custom-unit-button' }).props.onPress();
        await Promise.resolve();
      });

      const unitsState = await loadWeightUnitsState();
      expect(unitsState.customUnits.some((u) => u.name === 'Kettlebell' && u.massKg === 16)).toBe(true);
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });

  it('displays saved recent sessions on HomeScreen with body parts and volume', async () => {
    await saveWorkoutSession({
      id: 'home-session-1',
      title: 'Leg Day',
      bodyParts: ['legs'],
      exercises: [
        {
          id: 'ex-1',
          name: 'Squat',
          bodyPart: 'legs',
          restSeconds: 120,
          sets: [{ id: 's-1', weightKg: 100, reps: 10, completed: true }],
        },
      ],
      visibility: 'private',
      startedAt: '2026-12-15T12:00:00.000Z',
      completedAt: '2026-12-15T12:45:00.000Z',
      updatedAt: '2026-12-15T12:45:00.000Z',
    });

    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithProviders(<HomeScreen />);
      await Promise.resolve();
    });

    try {
      const homeText = collectText(tree.toJSON());
      expect(homeText).toContain('Leg Day');
      expect(homeText).toContain('1000 kg');
      expect(homeText).toContain('Nogi');

      await act(async () => {
        tree.root
          .findByProps({ testID: 'recent-session-home-session-1' })
          .props.onPress();
      });
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/history',
        params: { session: 'home-session-1' },
      });
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });
});
