import { assertPluginCompatibility, assertValidPluginMetadata } from '../core/plugins/validation';
import type { PluginMetadata, PluginModule } from '../types/plugin';
import type { ComponentType } from 'react';

const pluginGlobs = import.meta.glob('../plugins/*/index.ts');

type ModuleLoader = () => Promise<PluginModule>;
type ModuleMap = Record<string, ModuleLoader>;

export interface PluginRouteEntry {
  pluginId: string;
  route: string;
  metadata: PluginMetadata;
  loader: () => Promise<{ default: ComponentType<object> }>;
  parentPluginId?: string;
}

const modules: ModuleMap = pluginGlobs as unknown as ModuleMap;
const moduleIndex = new Map<string, ModuleLoader>();
const metadataById = new Map<string, PluginMetadata>();
const topLevelByRoute = new Map<string, PluginMetadata>();
const routeEntryByRoute = new Map<string, PluginRouteEntry>();

Object.entries(modules).forEach(([path, loader]) => {
  const parts = path.split('/');
  const pluginId = parts[parts.length - 2];
  moduleIndex.set(pluginId, loader);
});

let cacheReady = false;

function clearIndex() {
  metadataById.clear();
  topLevelByRoute.clear();
  routeEntryByRoute.clear();
}

function registerEntry(entry: PluginRouteEntry, seenIds: Set<string>, seenRoutes: Set<string>) {
  if (seenIds.has(entry.metadata.id)) {
    throw new Error(`Plugin id collision detected: ${entry.metadata.id}`);
  }
  if (seenRoutes.has(entry.route)) {
    throw new Error(`Plugin route collision detected: ${entry.route}`);
  }
  seenIds.add(entry.metadata.id);
  seenRoutes.add(entry.route);
  metadataById.set(entry.metadata.id, entry.metadata);
  routeEntryByRoute.set(entry.route, entry);
}

async function buildIndex() {
  if (cacheReady) return;

  clearIndex();

  const seenIds = new Set<string>();
  const seenRoutes = new Set<string>();

  for (const pluginId of moduleIndex.keys()) {
    const mod = await loadPluginById(pluginId);
    if (!mod) continue;

    const topRoute = mod.metadata.route;
    registerEntry(
      {
        pluginId: mod.metadata.id,
        route: topRoute,
        metadata: mod.metadata,
        loader: mod.loader,
      },
      seenIds,
      seenRoutes,
    );
    topLevelByRoute.set(topRoute, mod.metadata);

    if (!Array.isArray(mod.subPlugins)) continue;

    for (const subPlugin of mod.subPlugins) {
      assertValidPluginMetadata(subPlugin.metadata);
      const nestedRoute = `${topRoute}/${subPlugin.metadata.route}`;
      registerEntry(
        {
          pluginId: subPlugin.metadata.id,
          route: nestedRoute,
          metadata: subPlugin.metadata,
          loader: subPlugin.loader,
          parentPluginId: mod.metadata.id,
        },
        seenIds,
        seenRoutes,
      );
    }
  }

  cacheReady = true;
}

export function listAvailablePluginIds(): string[] {
  return Array.from(moduleIndex.keys());
}

export async function loadPluginById(id: string): Promise<PluginModule | null> {
  const loader = moduleIndex.get(id);
  if (!loader) return null;

  try {
    const mod = await loader();
    if (!mod || !mod.metadata || typeof mod.loader !== 'function') return null;
    assertValidPluginMetadata(mod.metadata);
    assertPluginCompatibility(mod.metadata);
    if (Array.isArray(mod.subPlugins)) {
      mod.subPlugins.forEach((subPlugin) => {
        assertValidPluginMetadata(subPlugin.metadata);
        assertPluginCompatibility(subPlugin.metadata);
      });
    }
    return mod;
  } catch {
    return null;
  }
}

export async function listAllMetadata(): Promise<PluginMetadata[]> {
  await buildIndex();
  return Array.from(topLevelByRoute.values());
}

export async function listPluginRouteEntries(): Promise<PluginRouteEntry[]> {
  await buildIndex();
  return Array.from(routeEntryByRoute.values());
}

export async function getPluginByRoute(route: string): Promise<PluginMetadata | null> {
  await buildIndex();
  return topLevelByRoute.get(route) ?? null;
}

export async function getPluginByPluginId(id: string): Promise<PluginMetadata | null> {
  await buildIndex();
  return metadataById.get(id) ?? null;
}

export async function getRouteEntry(route: string): Promise<PluginRouteEntry | null> {
  await buildIndex();
  return routeEntryByRoute.get(route) ?? null;
}
