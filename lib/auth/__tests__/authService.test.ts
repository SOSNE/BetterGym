import {
  ensureProfile,
  getSignedInAccount,
  onAuth,
  signIn,
  signOut,
  signUp,
  type AuthAccount,
} from '../authService';

import { getSupabaseClient } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({
  getSupabaseClient: jest.fn(),
}));
jest.mock('@/lib/i18n', () => ({
  detectDeviceLanguage: jest.fn(() => 'en'),
}));
jest.mock('@/lib/storage/preferencesStorage', () => ({
  loadPreferences: jest.fn(async () => ({
    themeMode: 'dark',
    accentId: 'sage',
    language: null,
    displayName: '',
    updatedAt: '2026-12-16T00:00:00.000Z',
  })),
}));

const USER = { id: 'user-1', email: 'a@b.co' };

/** Client fake: auth endpoints + a profiles table whose insert answers like supabase-js (no throw). */
function makeClient({ signedIn = true } = {}) {
  const inserted: unknown[] = [];
  const auth = {
    signUp: jest.fn(async () => ({})),
    signInWithPassword: jest.fn(async () => ({})),
    signOut: jest.fn(async () => ({})),
    getSession: jest.fn(async () =>
      signedIn ? { data: { session: { user: USER } } } : { data: { session: null } }
    ),
    onAuthStateChange: jest.fn((cb: (event: string, session: unknown) => void) => {
      (auth as unknown as { lastCb?: typeof cb }).lastCb = cb;
      return { data: { subscription: { unsubscribe: jest.fn() } } };
    }),
  };
  const client = {
    auth,
    from: jest.fn((table: string) => {
      if (table !== 'profiles') throw new Error(`unexpected table ${table}`);
      return {
        // resolves like supabase-js: insert() awaited directly, errors inside { error }
        insert: async (values: unknown) => {
          inserted.push(values);
          return { data: null, error: { code: '23505', message: 'duplicate key' } };
        },
        select: (_cols: string) => ({
          eq: (_col: string, _value: string) => ({
            maybeSingle: async () => ({ data: inserted.length > 0 ? { display_name: null } : null }),
          }),
        }),
      };
    }),
  };
  return { client, inserted, auth };
}

describe('authService', () => {
  beforeEach(() => {
    (getSupabaseClient as jest.Mock).mockReset();
  });

  it('is a no-op (no throw, no calls) when Supabase is unconfigured', async () => {
    (getSupabaseClient as jest.Mock).mockReturnValue(null);
    await expect(signUp('a@b.co', 'pw123')).resolves.toBeUndefined();
    await expect(signIn('a@b.co', 'pw123')).resolves.toBeUndefined();
    await expect(signOut()).resolves.toBeUndefined();
    await expect(getSignedInAccount()).resolves.toBeNull();
    const seen: Array<AuthAccount | null> = [];
    const unsubscribe = onAuth((account) => seen.push(account));
    expect(seen).toEqual([]);
    expect(() => unsubscribe()).not.toThrow();
  });

  it('signs up, signs in and signs out through auth', async () => {
    const { client } = makeClient();
    (getSupabaseClient as jest.Mock).mockReturnValue(client);
    await signUp('a@b.co', 'pw123');
    expect(client.auth.signUp).toHaveBeenCalledWith({ email: 'a@b.co', password: 'pw123' });
    await signIn('a@b.co', 'bad');
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'a@b.co',
      password: 'bad',
    });
    await signOut();
    expect(client.auth.signOut).toHaveBeenCalled();
  });

  it('rethrows sign-in errors so the form can localize them', async () => {
    const { client } = makeClient();
    (getSupabaseClient as jest.Mock).mockReturnValue(client);
    client.auth.signInWithPassword.mockRejectedValueOnce(new Error('Invalid login credentials'));
    await expect(signIn('a@b.co', 'nope')).rejects.toThrow('Invalid login credentials');
  });

  it('returns the signed-in account and null when signed out', async () => {
    const { client } = makeClient();
    (getSupabaseClient as jest.Mock).mockReturnValue(client);
    const account = await getSignedInAccount();
    expect(account).toMatchObject({ userId: 'user-1', email: 'a@b.co', displayName: null });

    (getSupabaseClient as jest.Mock).mockReturnValue(makeClient({ signedIn: false }).client);
    await expect(getSignedInAccount()).resolves.toBeNull();
  });

  it('onAuth fires only on account changes (dedupes token refreshes) and can unsubscribe', () => {
    const { client, auth } = makeClient();
    (getSupabaseClient as jest.Mock).mockReturnValue(client);
    const seen: Array<AuthAccount | null> = [];
    const unsubscribe = onAuth((account) => seen.push(account));

    const cb = (auth as unknown as { lastCb: (e: string, s: unknown) => void }).lastCb;
    cb('SIGNED_IN', { user: USER });
    cb('TOKEN_REFRESHED', { user: USER }); // same account -> ignored
    cb('SIGNED_OUT', null);

    expect(seen).toEqual([{ userId: 'user-1', email: 'a@b.co', displayName: null }, null]);
    unsubscribe();
  });

  it('ensureProfile inserts local preferences and swallows the duplicate error', async () => {
    const { client, inserted } = makeClient();
    (getSupabaseClient as jest.Mock).mockReturnValue(client);
    await expect(ensureProfile('user-1')).resolves.toBeUndefined();
    expect(inserted).toEqual([
      {
        id: 'user-1',
        preferred_language: 'en', // null preference -> detected device language
        preferred_theme_mode: 'dark',
        preferred_accent: 'sage',
      },
    ]);
  });

  it('ensureProfile does nothing without a client', async () => {
    (getSupabaseClient as jest.Mock).mockReturnValue(null);
    await expect(ensureProfile('user-1')).resolves.toBeUndefined();
  });
});