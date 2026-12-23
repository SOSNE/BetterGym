import React from 'react';
import { RefreshControl, Text } from 'react-native';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import HistoryScreen from '@/app/history';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';
import { resetWeightUnitsState } from '@/lib/storage/unitsStorage';
import {
  loadWorkoutSessions,
  resetWorkoutSessions,
  saveWorkoutSession,
} from '@/lib/storage/workoutsStorage';
import { deleteRemoteSession, pullRemoteSessions } from '@/lib/sync/workoutSync';
import type { WorkoutSession } from '@/types/workout';

jest.mock('expo-localization', () => ({ getLocales: jest.fn(() => [{ languageCode: 'pl' }]) }));
jest.mock('expo-router', () => ({
  useLocalSearchParams: jest.fn(() => ({})),
  router: { push: jest.fn(), navigate: jest.fn() },
}));
jest.mock('@expo/vector-icons/Ionicons', () => 'Ionicons');
jest.mock('@/lib/sync/workoutSync', () => ({
  deleteRemoteSession: jest.fn(async () => true),
  pullRemoteSessions: jest.fn(async () => 0),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const session = (id: string, startedAt: string, title: string): WorkoutSession => ({
  id,
  title,
  bodyParts: ['chest'],
  visibility: 'private',
  startedAt,
  completedAt: startedAt,
  updatedAt: startedAt,
  exercises: [
    {
      id: `${id}-e`,
      name: 'Bench',
      bodyPart: 'chest',
      restSeconds: 0,
      note: 'seat 3',
      sets: [
        { id: `${id}-s1`, weightKg: 60, reps: 8, completed: true, rpe: 8.5 },
        { id: `${id}-s2`, weightKg: 70, reps: 5, completed: false },
      ],
    },
  ],
});

const flat = (node: unknown): string => {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flat).join('');
  return flat((node as { children?: unknown }).children);
};
const text = (tree: renderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(Text)
    .map((n) => flat(n.children))
    .join(' | ');

describe('HistoryScreen', () => {
  const render = async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light">
            <HistoryScreen />
          </AppThemeProvider>
        </I18nextProvider>
      );
      await Promise.resolve();
    });
    return tree;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    await initI18n();
    await act(async () => {
      await i18n.changeLanguage('pl');
    });
    await resetWorkoutSessions();
    await resetWeightUnitsState();
  });

  it('shows an empty message without sessions', async () => {
    const tree = await render();
    expect(tree.root.findAllByProps({ testID: 'history-empty' }).length).toBeGreaterThan(0);
    await act(async () => tree.unmount());
  });

  it('lists all sessions newest first and expands done sets with rpe and note', async () => {
    await saveWorkoutSession(session('old', '2026-01-01T10:00:00Z', 'Old'));
    await saveWorkoutSession(session('new', '2026-02-01T10:00:00Z', 'New'));
    const tree = await render();

    const ids = tree.root
      .findAll((n) => typeof n.props.testID === 'string' && n.props.testID.startsWith('history-session-'))
      .map((n) => n.props.testID);
    expect(ids[0]).toBe('history-session-new');
    expect(text(tree)).not.toContain('60 kg');

    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-toggle-new' })[0].props.onPress();
    });
    expect(text(tree)).toContain('1.  60 kg × 8  ·  RPE 8.5');
    expect(text(tree)).toContain('seat 3');
    expect(text(tree)).not.toContain('70 kg'); // undone set hidden

    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-toggle-new' })[0].props.onPress();
    });
    expect(text(tree)).not.toContain('60 kg ×');
    await act(async () => tree.unmount());
  });

  it('hands a session to the Workout tab for editing', async () => {
    const { router } = jest.requireMock('expo-router') as {
      router: { push: jest.Mock; navigate: jest.Mock };
    };
    await saveWorkoutSession(session('edit-me', '2026-03-01T10:00:00Z', 'Edit Me'));
    const tree = await render();

    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-toggle-edit-me' })[0].props.onPress();
    });
    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-edit-edit-me' })[0].props.onPress();
    });
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/workout',
      params: { edit: 'edit-me' },
    });
    await act(async () => tree.unmount());
  });

  it('shows the session note when expanded and hides it when collapsed', async () => {
    await saveWorkoutSession({ ...session('note-me', '2026-03-02T10:00:00Z', 'Note Me'), note: 'Best session' });
    const tree = await render();

    expect(text(tree)).not.toContain('Best session'); // hidden until expanded
    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-toggle-note-me' })[0].props.onPress();
    });
    expect(text(tree)).toContain('Best session');

    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-toggle-note-me' })[0].props.onPress();
    });
    expect(text(tree)).not.toContain('Best session');
    await act(async () => tree.unmount());
  });

  it('pull-to-refresh pulls remote sessions and rereads storage', async () => {
    await saveWorkoutSession(session('fresh', '2026-04-01T10:00:00Z', 'Fresh'));
    const tree = await render();

    await act(async () => {
      tree.root.findByType(RefreshControl).props.onRefresh();
      for (let i = 0; i < 5; i++) {
        await Promise.resolve(); // pull + storage reread resolve in microtasks
      }
    });

    expect(pullRemoteSessions).toHaveBeenCalledTimes(1);
    expect(text(tree)).toContain('Fresh');
    await act(async () => tree.unmount());
  });

  it('deletes a session locally and remotely after themed confirmation', async () => {
    await saveWorkoutSession(session('gone', '2026-03-01T10:00:00Z', 'Gone'));
    const tree = await render();

    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-toggle-gone' })[0].props.onPress();
    });
    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-delete-gone' })[0].props.onPress();
    });
    await act(async () => {
      tree.root.findAllByProps({ testID: 'themed-alert-button-0' })[0].props.onPress();
      await Promise.resolve();
    });

    expect(await loadWorkoutSessions()).toHaveLength(0);
    expect(deleteRemoteSession).toHaveBeenCalledWith('gone');
    expect(tree.root.findAllByProps({ testID: 'history-session-gone' })).toHaveLength(0);
    await act(async () => tree.unmount());
  });

  it('shows the photo as the first pager page and the breakdown after a swipe', async () => {
    await saveWorkoutSession({
      ...session('photo-me', '2026-03-05T10:00:00Z', 'Photo Me'),
      photoUrl: 'https://bettergym.supabase.co/storage/v1/object/public/workout-photos/u1/s1.jpg',
    });
    const tree = await render();

    // collapsed: no photo, no pager
    expect(tree.root.findAllByProps({ testID: 'history-pager' })).toHaveLength(0);

    await act(async () => {
      tree.root.findAllByProps({ testID: 'history-toggle-photo-me' })[0].props.onPress();
    });
    expect(tree.root.findAllByProps({ testID: 'history-photo' }).length).toBeGreaterThan(0);
    expect(tree.root.findAllByProps({ testID: 'history-dot-0' }).length).toBeGreaterThan(0);
    expect(tree.root.findAllByProps({ testID: 'history-dot-1' }).length).toBeGreaterThan(0);
    expect(text(tree)).toContain('Bench'); // breakdown rendered on the second page

    // a swipe to the second page flips the active dot
    const dotColor = (id: string) => {
      const node = tree.root.findAllByProps({ testID: id })[0];
      const flat = (Array.isArray(node.props.style) ? node.props.style : [node.props.style]).flat();
      return flat.find((s: object) => s && 'backgroundColor' in s)?.backgroundColor;
    };
    const pager = () => tree.root.findAllByProps({ testID: 'history-pager' })[0];
    await act(async () => {
      pager().props.onLayout({ nativeEvent: { layout: { width: 320, height: 100 } } });
    });
    await act(async () => {
      pager().props.onScroll({ nativeEvent: { contentOffset: { x: 320 } } });
    });
    expect(dotColor('history-dot-0')).not.toBe(dotColor('history-dot-1'));
    await act(async () => tree.unmount());
  });
});
