import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

import type { Database } from '@/types/database';

const SECURE_STORE_CHUNK_SIZE = 1800;
const CHUNK_META_PREFIX = '__bettergym_chunks__:';

export interface SupabaseStorageAdapter {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

/**
 * Mobile SecureStore adapter that splits values larger than 1800 characters
 * to avoid Android/iOS SecureStore per-item size limits on JWT sessions.
 */
export const secureStoreAdapter: SupabaseStorageAdapter = {
  async getItem(key: string): Promise<string | null> {
    try {
      const value = await SecureStore.getItemAsync(key);
      if (!value) {
        return null;
      }
      if (!value.startsWith(CHUNK_META_PREFIX)) {
        return value;
      }
      const chunkCount = Number(value.slice(CHUNK_META_PREFIX.length));
      if (!Number.isInteger(chunkCount) || chunkCount <= 0) {
        return null;
      }
      const chunks = await Promise.all(
        Array.from({ length: chunkCount }, (_, index) =>
          SecureStore.getItemAsync(`${key}.chunk_${index}`)
        )
      );
      if (chunks.some((chunk) => chunk === null)) {
        return null;
      }
      return chunks.join('');
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      await removeChunks(key);
      if (value.length <= SECURE_STORE_CHUNK_SIZE) {
        await SecureStore.setItemAsync(key, value);
        return;
      }

      const chunkCount = Math.ceil(value.length / SECURE_STORE_CHUNK_SIZE);
      for (let i = 0; i < chunkCount; i++) {
        const chunk = value.slice(i * SECURE_STORE_CHUNK_SIZE, (i + 1) * SECURE_STORE_CHUNK_SIZE);
        await SecureStore.setItemAsync(`${key}.chunk_${i}`, chunk);
      }
      await SecureStore.setItemAsync(key, `${CHUNK_META_PREFIX}${chunkCount}`);
    } catch {
      // Avoid crashing offline/dev sessions if SecureStore is temporarily unavailable.
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      await removeChunks(key);
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Ignore deletion errors.
    }
  },
};

async function removeChunks(key: string): Promise<void> {
  const existing = await SecureStore.getItemAsync(key);
  if (!existing || !existing.startsWith(CHUNK_META_PREFIX)) {
    return;
  }
  const chunkCount = Number(existing.slice(CHUNK_META_PREFIX.length));
  if (!Number.isInteger(chunkCount) || chunkCount <= 0) {
    return;
  }
  await Promise.all(
    Array.from({ length: chunkCount }, (_, index) =>
      SecureStore.deleteItemAsync(`${key}.chunk_${index}`)
    )
  );
}

export interface SupabaseConfigStatus {
  isConfigured: boolean;
  url: string | null;
}

export function getSupabaseConfigStatus(
  env: Record<string, string | undefined> = process.env
): SupabaseConfigStatus {
  const rawUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? env['EXPO_PUBLIC_SUPABASE_URL'])?.trim();
  const rawKey = (
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? env['EXPO_PUBLIC_SUPABASE_ANON_KEY']
  )?.trim();

  const hasValidUrl = Boolean(
    rawUrl &&
      /^https?:\/\/.+/.test(rawUrl) &&
      !rawUrl.includes('your-project-ref')
  );
  const hasValidKey = Boolean(rawKey && !rawKey.includes('your-supabase-anon-key'));

  return {
    isConfigured: hasValidUrl && hasValidKey,
    url: hasValidUrl ? rawUrl! : null,
  };
}

let cachedClient: MobileSupabaseClient | null = null;

export type MobileSupabaseClient = ReturnType<typeof createMobileSupabaseClient>;

export function createMobileSupabaseClient(url: string, anonKey: string) {
  return createClient<Database>(url, anonKey, {
    auth: {
      storage: secureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Lazily returns a configured mobile Supabase client, or null when Supabase
 * environment variables are missing/placeholder so offline local features keep working.
 */
export function getSupabaseClient(
  env: Record<string, string | undefined> = process.env
): MobileSupabaseClient | null {
  if (cachedClient) {
    return cachedClient;
  }

  const status = getSupabaseConfigStatus(env);
  const anonKey = (
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? env['EXPO_PUBLIC_SUPABASE_ANON_KEY']
  )?.trim();
  if (!status.isConfigured || !status.url || !anonKey) {
    return null;
  }

  cachedClient = createMobileSupabaseClient(status.url, anonKey);
  return cachedClient;
}

export function resetSupabaseClientCache(): void {
  cachedClient = null;
}
