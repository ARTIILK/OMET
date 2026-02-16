import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PluginMetadata } from '../../types/plugin';
import { assertNoPluginCollision, assertValidPluginMetadata } from './validation';

export type PluginRegistryEntry = {
  metadata: PluginMetadata;
  enabled: boolean;
  assignedRoles: PluginMetadata['allowedRoles'];
};

type PluginRegistrySlice = {
  registry: Record<string, PluginRegistryEntry>;
  isEnabled: (id: string) => boolean;
  list: () => PluginMetadata[];
};

type PluginActionsSlice = {
  enable: (id: string) => void;
  disable: (id: string) => void;
  assignRoles: (id: string, roles: PluginMetadata['allowedRoles']) => void;
  registerPlugin: (metadata: PluginMetadata, enabled?: boolean) => void;
  unregisterPlugin: (id: string) => void;
};

export type PluginState = PluginRegistrySlice & PluginActionsSlice;

const createStoreImpl = (set: (fn: (s: PluginState) => Partial<PluginState>) => void, get: () => PluginState): PluginState => ({
  registry: {},
  enable: (id) =>
    set((state) => {
      const current = state.registry[id];
      if (!current) return {};
      return { registry: { ...state.registry, [id]: { ...current, enabled: true } } };
    }),
  disable: (id) =>
    set((state) => {
      const current = state.registry[id];
      if (!current) return {};
      return { registry: { ...state.registry, [id]: { ...current, enabled: false } } };
    }),
  assignRoles: (id, roles) =>
    set((state) => {
      const current = state.registry[id];
      if (!current) return {};
      return { registry: { ...state.registry, [id]: { ...current, assignedRoles: roles } } };
    }),
  registerPlugin: (metadata, enabled = true) =>
    set((state) => {
      const existing = Object.values(state.registry).map((entry) => entry.metadata);
      assertValidPluginMetadata(metadata);
      assertNoPluginCollision(existing, metadata);
      return {
        registry: {
          ...state.registry,
          [metadata.id]: {
            metadata,
            enabled,
            assignedRoles: metadata.allowedRoles,
          },
        },
      };
    }),
  unregisterPlugin: (id) =>
    set((state) => {
      const next = { ...state.registry };
      delete next[id];
      return { registry: next };
    }),
  isEnabled: (id) => Boolean(get().registry[id]?.enabled),
  list: () => Object.values(get().registry).map((entry) => entry.metadata),
});

const isVitest = typeof process !== 'undefined' && Boolean(process.env?.VITEST);

export const usePluginStore = isVitest
  ? create<PluginState>()(createStoreImpl)
  : create<PluginState>()(persist(createStoreImpl, { name: 'app-plugins' }));
