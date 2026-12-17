import { useCallback, useState } from 'react';

import { useTheme } from '@/contexts/ThemeContext';
import { pullRemoteSessions } from '@/lib/sync/workoutSync';

/**
 * Shared pull-to-refresh: merge remote sessions (no-op when signed out or
 * offline), then reread local data via onRefreshed. Spread onto RefreshControl.
 */
export function usePullToRefresh(onRefreshed: () => Promise<void> | void) {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await pullRemoteSessions();
    } catch {
      // offline: fall through to the local reread
    }
    await onRefreshed();
    setRefreshing(false);
  }, [onRefreshed]);
  return {
    refreshing,
    onRefresh,
    tintColor: colors.accent,
    colors: [colors.accent],
  };
}