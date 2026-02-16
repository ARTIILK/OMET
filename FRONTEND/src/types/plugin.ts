import React from 'react';

export type Role = 'admin' | 'staff' | 'student';

export interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  apiVersion?: string;
  allowedRoles: Role[];
  route: string; // route under /dashboard/plugins/:route
  icon?: string;
}

export interface PluginModule {
  metadata: PluginMetadata;
  loader: () => Promise<{ default: React.ComponentType<object> }>;
  // Optional nested sub-plugins
  subPlugins?: Array<{
    metadata: PluginMetadata;
    loader: () => Promise<{ default: React.ComponentType<object> }>;
  }>;
  // Optional settings schema (kept strongly typed as unknown)
  settingsSchema?: unknown;
}
