import React, { createContext, useContext, type ReactNode } from 'react';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/supabase';

type SyncStatus = 'synced' | 'syncing' | 'offline' | 'not_configured' | 'error';
type SyncCtx = {
  status: SyncStatus;
  lastSyncedAt: string | null;
  pendingCount: number;
  syncNow: () => Promise<void>;
  restoreFromCloud: () => Promise<void>;
};

const Ctx = createContext<SyncCtx>({
  status: 'not_configured',
  lastSyncedAt: null,
  pendingCount: 0,
  syncNow: async () => {},
  restoreFromCloud: async () => {},
});

export function SyncProvider({ children }: { children: ReactNode }) {
  const isConfigured = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
  const status: SyncStatus = isConfigured ? 'offline' : 'not_configured';

  const value: SyncCtx = {
    status,
    lastSyncedAt: null,
    pendingCount: 0,
    syncNow: async () => {},
    restoreFromCloud: async () => {},
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSync() {
  return useContext(Ctx);
}
