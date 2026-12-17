import React from 'react';
import { Text } from 'react-native';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import LibraryScreen from '@/app/library';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';
import { BODY_PART_IDS } from '@/types/workout';

import { FreeExerciseDbEntry, ExercisePl } from '@/types/exercise';

const DATASET: readonly FreeExerciseDbEntry[] = require('../assets/data/exercises.json');
const datasetByName = (name: string) => DATASET.find((e) => e.name === name);
const TRANSLATIONS_PL: Record<string, ExercisePl> = require('../locales/exercises-pl.json');
const expectedName = (id: string, enName: string) => TRANSLATIONS_PL[id]?.name ?? enName;
const expectedFirstStep = (id: string) =>
  TRANSLATIONS_PL[id]?.instructions?.[0] ?? datasetByName('Barbell Squat')!.instructions[0];

function instanceText(node: unknown): string {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(instanceText).join(' ');
  return instanceText((node as { children?: unknown }).children ?? []);
}

jest.mock('expo-localization', () => ({
  getLocales: jest.fn(() => [{ languageCode: 'pl' }]),
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactActual = require('react');
  return {
    SafeAreaView: ({ children, style }: { children: React.ReactNode; style?: unknown }) =>
      ReactActual.createElement('View', { style }, children),
  };
});

jest.mock('expo-video', () => {
  const ReactActual = require('react');
  const player = {
    playing: false,
    currentTime: 0,
    duration: 5,
    play: jest.fn(),
    pause: jest.fn(),
    replay: jest.fn(),
  };
  return {
    useVideoPlayer: jest.fn(() => player),
    VideoView: (props: { testID?: string; style?: unknown }) =>
      ReactActual.createElement('View', { testID: props.testID, style: props.style }),
  };
});

jest.mock('expo-image', () => {
  const ReactActual = require('react');
  return {
    Image: (props: { testID?: string; style?: unknown }) =>
      ReactActual.createElement('View', { testID: props.testID, style: props.style }),
  };
});

jest.setTimeout(15000);

describe('LibraryScreen', () => {
  beforeEach(async () => {
    await initI18n();
    await act(async () => {
      await i18n.changeLanguage('pl');
    });
  });

  const renderScreen = async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
            <LibraryScreen />
          </AppThemeProvider>
        </I18nextProvider>
      );
      await Promise.resolve();
    });
    return tree;
  };

  it('filters the flat list to a chosen body part from the drawer', async () => {
    const tree = await renderScreen();
    try {
      for (const id of BODY_PART_IDS) {
        await act(async () => {
          tree.root.findByProps({ testID: 'library-filter-menu' }).props.onPress();
        });
        await act(async () => {
          tree.root.findByProps({ testID: `library-filter-${id}` }).props.onPress();
        });
        // Drawer closes after picking; the list shows only that body part's cards.
        const cards = tree.root.findAll(
          (node) =>
            typeof node.props.testID === 'string' &&
            node.props.testID.startsWith('library-exercise-')
        );
        expect(cards.length).toBeGreaterThan(0);
      }
      await act(async () => {
        tree.root.findByProps({ testID: 'library-filter-menu' }).props.onPress();
      });
      expect(tree.root.findByProps({ testID: 'library-filter-all' })).toBeTruthy();
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });

  it('finds an exercise by name and renders the dataset name', async () => {
    const tree = await renderScreen();
    try {
      await act(async () => {
        tree.root.findByProps({ testID: 'library-search-input' }).props.onChangeText('barbell squat');
      });
      const names = tree.root
        .findAllByType(Text)
        .map((n) => instanceText(n.children))
        .join(' ');
      expect(names).toContain(expectedName('Barbell_Squat', 'Barbell Squat')); // dataset name, translated when present
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });

  it('narrows the list when searching by name', async () => {
    const tree = await renderScreen();
    try {
      await act(async () => {
        tree.root.findByProps({ testID: 'library-search-input' }).props.onChangeText('romanian');
      });
      expect(
        tree.root.findByProps({ testID: 'library-exercise-Romanian_Deadlift' })
      ).toBeTruthy();
      expect(() => tree.root.findByProps({ testID: 'library-exercise-Barbell_Squat' })).toThrow(); // narrowed to the hits only
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });

  it('expands an exercise without a video into instructions and a network image', async () => {
    const tree = await renderScreen();
    try {
      await act(async () => {
        tree.root.findByProps({ testID: 'library-search-input' }).props.onChangeText('barbell squat');
      });
      await act(async () => {
        tree.root.findByProps({ testID: 'library-exercise-Barbell_Squat' }).props.onPress();
      });
      const text = tree.root
        .findAllByType(Text)
        .map((n) => instanceText(n.children))
        .join(' ');
      expect(text).toContain(expectedFirstStep('Barbell_Squat'));
      expect(tree.root.findByProps({ testID: 'library-image-Barbell_Squat' })).toBeTruthy();
      expect(() => tree.root.findByProps({ testID: 'library-video-Barbell_Squat' })).toThrow();
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });

  it('expands an exercise with a matched name into the local video demo', async () => {
    const tree = await renderScreen();
    try {
      await act(async () => {
        tree.root.findByProps({ testID: 'library-search-input' }).props.onChangeText('pushups');
      });
      await act(async () => {
        tree.root.findByProps({ testID: 'library-exercise-Pushups' }).props.onPress();
      });
      expect(tree.root.findByProps({ testID: 'library-video-Pushups' })).toBeTruthy();
      expect(tree.root.findByProps({ testID: 'library-video-toggle-Pushups' })).toBeTruthy();
      expect(() => tree.root.findByProps({ testID: 'library-image-Pushups' })).toThrow();
    } finally {
      await act(async () => {
        tree.unmount();
      });
    }
  });
});
