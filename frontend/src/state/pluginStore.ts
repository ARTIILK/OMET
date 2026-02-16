import { create } from "zustand";

import api from "../utils/api";

export type Plugin = {
  id: number;
  name: string;
  slug: string;
  description: string;
  version: string;
  is_active: boolean;
  installed_at: string;
  activated_at: string | null;
};

type PluginState = {
  plugins: Plugin[];
  activePlugins: Plugin[];
  isLoading: boolean;
  fetchPlugins: () => Promise<void>;
  activatePlugin: (slug: string) => Promise<void>;
  deactivatePlugin: (slug: string) => Promise<void>;
  resetPlugins: () => void;
};

const mergePlugin = (plugins: Plugin[], plugin: Plugin) => {
  const found = plugins.some((item) => item.slug === plugin.slug);
  if (!found) {
    return [...plugins, plugin];
  }
  return plugins.map((item) => (item.slug === plugin.slug ? plugin : item));
};

const extractActivePlugins = (plugins: Plugin[]) =>
  plugins.filter((plugin) => plugin.is_active);

export const usePluginStore = create<PluginState>((set, get) => ({
  plugins: [],
  activePlugins: [],
  isLoading: false,
  fetchPlugins: async () => {
    set({ isLoading: true });
    try {
      const response = await api.get<Plugin[]>("plugins/");
      const plugins = response.data;
      set({
        plugins,
        activePlugins: extractActivePlugins(plugins),
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  activatePlugin: async (slug) => {
    const response = await api.patch<Plugin>(`plugins/${slug}/`, {
      is_active: true,
    });
    const plugins = mergePlugin(get().plugins, response.data);
    set({
      plugins,
      activePlugins: extractActivePlugins(plugins),
    });
  },
  deactivatePlugin: async (slug) => {
    const response = await api.patch<Plugin>(`plugins/${slug}/`, {
      is_active: false,
    });
    const plugins = mergePlugin(get().plugins, response.data);
    set({
      plugins,
      activePlugins: extractActivePlugins(plugins),
    });
  },
  resetPlugins: () => {
    set({ plugins: [], activePlugins: [], isLoading: false });
  },
}));
