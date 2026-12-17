import React from 'react';
import { I18nextProvider } from 'react-i18next';
import renderer, { act } from 'react-test-renderer';

import SettingsScreen from '@/app/settings';
import { AppThemeProvider } from '@/contexts/ThemeContext';
import i18n, { initI18n } from '@/lib/i18n';
import * as authService from '@/lib/auth/authService';

jest.mock('expo-localization', () => ({ getLocales: jest.fn(() => [{ languageCode: 'pl' }]) }));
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
jest.mock('@/lib/supabase', () => ({
  getSupabaseConfigStatus: jest.fn(() => ({
    isConfigured: true,
    url: 'https://example.supabase.co',
  })),
}));

// Auth service fully mocked: the screen test drives sign-in/out through the
// mocked onAuth subscription, exactly like the real Supabase client would.
jest.mock('@/lib/auth/authService', () => ({
  ensureProfile: jest.fn(async () => undefined),
  getSignedInAccount: jest.fn(async () => null),
  onAuth: jest.fn(() => () => undefined),
  signIn: jest.fn(async () => undefined),
  signOut: jest.fn(async () => undefined),
  signUp: jest.fn(async () => undefined),
}));

type Root = renderer.ReactTestRenderer['root'];

const flat = (node: unknown): string => {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flat).join('');
  return flat((node as { children?: unknown }).children);
};

jest.setTimeout(15000);

describe('SettingsScreen account panel', () => {
  let tree!: renderer.ReactTestRenderer;
  let root: Root;
  let authListener: (account: unknown) => void;

  beforeEach(async () => {
    jest.clearAllMocks();
    (authService.onAuth as jest.Mock).mockImplementation(
      (listener: (account: unknown) => void) => {
        authListener = listener;
        return () => undefined;
      }
    );
    (authService.getSignedInAccount as jest.Mock).mockResolvedValue(null);
    await initI18n();
    await act(async () => {
      await i18n.changeLanguage('pl');
    });
    await act(async () => {
      tree = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
            <SettingsScreen />
          </AppThemeProvider>
        </I18nextProvider>
      );
      await Promise.resolve();
    });
    root = tree.root;
  });

  afterEach(async () => {
    await act(async () => {
      tree.unmount();
    });
  });

  it('signs in, shows the signed-in section with e-mail, and signs out', async () => {
    // Supabase configured: the form shows with e-mail + password inputs.
    expect(root.findAllByProps({ testID: 'auth-email-input' }).length).toBeGreaterThan(0);
    expect(root.findAllByProps({ testID: 'auth-password-input' }).length).toBeGreaterThan(0);

    await act(async () => {
      root.findByProps({ testID: 'auth-email-input' }).props.onChangeText('jan@example.com');
      root.findByProps({ testID: 'auth-password-input' }).props.onChangeText('pw123');
    });
    await act(async () => {
      root.findByProps({ testID: 'auth-sign-in' }).props.onPress();
      await Promise.resolve();
    });
    expect(authService.signIn).toHaveBeenCalledWith('jan@example.com', 'pw123');

    // Supabase fires SIGNED_IN: the panel switches to the signed-in section.
    await act(async () => {
      authListener({ userId: 'u1', email: 'jan@example.com', displayName: null });
      await Promise.resolve();
    });
    expect(
      flat(root.findByProps({ testID: 'auth-account' }).children).trim()
    ).toBe('jan@example.com');
    expect(authService.ensureProfile).toHaveBeenCalledWith('u1');
    expect(root.findAllByProps({ testID: 'auth-email-input' })).toHaveLength(0);

    await act(async () => {
      root.findByProps({ testID: 'auth-sign-out' }).props.onPress();
      await Promise.resolve();
    });
    expect(authService.signOut).toHaveBeenCalled();

    await act(async () => {
      authListener(null);
      await Promise.resolve();
    });
    expect(root.findAllByProps({ testID: 'auth-email-input' }).length).toBeGreaterThan(0);
  });

  it('signs up with the same form and maps wrong credentials onto an i18n error key', async () => {
    (authService.signUp as jest.Mock).mockRejectedValueOnce(new Error('User already registered'));

    await act(async () => {
      root.findByProps({ testID: 'auth-email-input' }).props.onChangeText('a@b.co');
      root.findByProps({ testID: 'auth-password-input' }).props.onChangeText('short');
    });
    await act(async () => {
      root.findByProps({ testID: 'auth-sign-up' }).props.onPress();
      await Promise.resolve();
    });
    expect(authService.signUp).toHaveBeenCalledWith('a@b.co', 'short');
    expect(flat(root.findByProps({ testID: 'auth-error' }).children)).toContain(
      'Konto z tym adresem e-mail już istnieje.'
    );
  });

  it('shows the unconfigured hint instead of the form when Supabase keys are missing', async () => {
    // Re-render with the unconfigured status (the default before this suite's mock).
    const { getSupabaseConfigStatus } = jest.requireMock('@/lib/supabase') as {
      getSupabaseConfigStatus: jest.Mock;
    };
    // Every render must see the unconfigured status (effects re-render).
    getSupabaseConfigStatus.mockImplementation(() => ({
      isConfigured: false,
      url: null,
    }));

    let bare!: renderer.ReactTestRenderer;
    await act(async () => {
      bare = renderer.create(
        <I18nextProvider i18n={i18n}>
          <AppThemeProvider skipInitialLoad initialThemeMode="light" initialAccentId="sage">
            <SettingsScreen />
          </AppThemeProvider>
        </I18nextProvider>
      );
      await Promise.resolve();
    });
    expect(bare.root.findAllByProps({ testID: 'auth-email-input' }).length).toBe(0);
    expect(flat(bare.toJSON())).toContain('.env');
    await act(async () => {
      bare.unmount();
    });
  });
});