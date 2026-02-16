import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AuditEntry = {
  id: string;
  timestamp: number;
  user?: { id: string; name: string; role?: string };
  action: string;
  details?: Record<string, unknown>;
};

interface AuditState {
  entries: AuditEntry[];
  record: (entry: Omit<AuditEntry, 'id' | 'timestamp'>) => void;
  clear: () => void;
}

const createAuditStore = (set: (fn: (s: AuditState) => Partial<AuditState>) => void): AuditState => ({
  entries: [],
  record: (entry) =>
    set((state) => ({
      entries: [
        {
          ...entry,
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          timestamp: Date.now(),
        },
        ...state.entries,
      ].slice(0, 500),
    })),
  clear: () => set(() => ({ entries: [] })),
});

const isVitest = typeof process !== 'undefined' && Boolean(process.env?.VITEST);

export const useAuditStore = isVitest
  ? create<AuditState>()(createAuditStore)
  : create<AuditState>()(persist(createAuditStore, { name: 'app-audit' }));
