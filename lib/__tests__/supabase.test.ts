import * as SecureStore from 'expo-secure-store';

import {
  getSupabaseClient,
  getSupabaseConfigStatus,
  resetSupabaseClientCache,
  secureStoreAdapter,
} from '../supabase';

jest.mock('expo-secure-store', () => {
  const store: Record<string, string> = {};
  return {
    getItemAsync: jest.fn(async (key: string) => (key in store ? store[key] : null)),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store[key] = value;
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      delete store[key];
    }),
  };
});

describe('supabase mobile setup', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    resetSupabaseClientCache();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('reports unconfigured when env vars are missing or placeholders', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

    expect(getSupabaseConfigStatus()).toEqual({ isConfigured: false, url: null });
    expect(getSupabaseClient()).toBeNull();

    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://your-project-ref.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'your-supabase-anon-key';

    expect(getSupabaseConfigStatus().isConfigured).toBe(false);
    expect(getSupabaseClient()).toBeNull();
  });

  it('creates mobile client safely when valid env vars are provided', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://abc123.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test';

    const status = getSupabaseConfigStatus();
    expect(status).toEqual({
      isConfigured: true,
      url: 'https://abc123.supabase.co',
    });

    const client = getSupabaseClient();
    expect(client).not.toBeNull();
    expect(getSupabaseClient()).toBe(client);
  });

  it('stores, reads, chunks, and deletes session values in SecureStore', async () => {
    await secureStoreAdapter.setItem('sb-session', 'short-token');
    expect(await secureStoreAdapter.getItem('sb-session')).toBe('short-token');

    const longToken = 'x'.repeat(4000);
    await secureStoreAdapter.setItem('sb-session', longToken);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith('sb-session.chunk_0', expect.any(String));
    expect(await secureStoreAdapter.getItem('sb-session')).toBe(longToken);

    await secureStoreAdapter.removeItem('sb-session');
    expect(await secureStoreAdapter.getItem('sb-session')).toBeNull();
  });
});
