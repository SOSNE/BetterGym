import { detectDeviceLanguage } from '@/lib/i18n';
import { getSupabaseClient, type MobileSupabaseClient } from '@/lib/supabase';
import { loadPreferences } from '@/lib/storage/preferencesStorage';

/** Minimal signed-in identity used by the Settings account panel. */
export interface AuthAccount {
  userId: string;
  email: string | null;
  displayName: string | null;
}

type SupabaseClientLike = MobileSupabaseClient;

export async function signUp(email: string, password: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.auth.signUp({ email, password });
  if (error) throw error;
}

export async function signIn(email: string, password: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** Local session removal only; on-device workout data stays untouched. */
export async function signOut(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

/** Currently signed-in account (with profile display name), or null when signed out / unconfigured. */
export async function getSignedInAccount(): Promise<AuthAccount | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const account = await accountWithDisplayName(client, {
    userId: user.id,
    email: user.email ?? null,
    displayName: null,
  });
  return account;
}

async function accountWithDisplayName(
  client: SupabaseClientLike,
  account: AuthAccount
): Promise<AuthAccount> {
  const { data } = await client
    .from('profiles')
    .select('display_name')
    .eq('id', account.userId)
    .maybeSingle();
  return { ...account, displayName: data?.display_name ?? null };
}

/**
 * Auth-state subscription. Fires only when the account actually changes, so a
 * profile backfill runs once per sign-in, not on every token refresh.
 * Returns an unsubscribe function (no-op when Supabase is unconfigured).
 */
export function onAuth(listener: (account: AuthAccount | null) => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};
  let lastKey = '';
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    const user = session?.user;
    const account = user ? { userId: user.id, email: user.email ?? null, displayName: null } : null;
    const key = account ? `${account.userId}:${account.email ?? ''}` : '';
    if (key === lastKey) return;
    lastKey = key;
    listener(account);
  });
  return () => data.subscription.unsubscribe();
}

/**
 * Creates the profile row from local preferences on first sign-in.
 * An existing profile is never overwritten (duplicate = keep stored values);
 * other errors are swallowed so sign-in itself cannot fail because of this.
 */
export async function ensureProfile(userId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const prefs = await loadPreferences();
  // 23505 (profile exists) means the stored preferences win; other errors are
  // swallowed so sign-in itself cannot fail because of this insert.
  await client.from('profiles').insert({
    id: userId,
    ...(prefs.displayName ? { display_name: prefs.displayName } : {}),
    preferred_language: prefs.language ?? detectDeviceLanguage(),
    preferred_theme_mode: prefs.themeMode,
    preferred_accent: prefs.accentId,
  });
}