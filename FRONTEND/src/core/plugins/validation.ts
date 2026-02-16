import type { PluginMetadata, Role } from '../../types/plugin';

const VALID_ROLES: Role[] = ['admin', 'staff', 'student'];
const SEMVER_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
export const CORE_PLUGIN_API_VERSION = '1.0.0';

export function validatePluginMetadata(metadata: PluginMetadata): string[] {
  const errors: string[] = [];

  if (!metadata.id || !/^[a-z0-9][a-z0-9-_]*$/i.test(metadata.id)) {
    errors.push('Invalid plugin id format.');
  }

  if (!metadata.route || !/^[a-z0-9][a-z0-9-_]*$/i.test(metadata.route)) {
    errors.push('Invalid plugin route format.');
  }

  if (!SEMVER_PATTERN.test(metadata.version)) {
    errors.push('Invalid plugin version format. Expected semver.');
  }

  if (metadata.apiVersion && !SEMVER_PATTERN.test(metadata.apiVersion)) {
    errors.push('Invalid plugin apiVersion format. Expected semver.');
  }

  if (!Array.isArray(metadata.allowedRoles) || metadata.allowedRoles.length === 0) {
    errors.push('allowedRoles must be a non-empty array.');
  } else if (metadata.allowedRoles.some((role) => !VALID_ROLES.includes(role))) {
    errors.push('allowedRoles contains invalid role values.');
  }

  return errors;
}

export function assertValidPluginMetadata(metadata: PluginMetadata): void {
  const errors = validatePluginMetadata(metadata);
  if (errors.length > 0) {
    throw new Error(`Plugin metadata invalid: ${errors.join(' ')}`);
  }
}

export function assertPluginCompatibility(metadata: PluginMetadata): void {
  const target = metadata.apiVersion ?? CORE_PLUGIN_API_VERSION;
  const coreMajor = CORE_PLUGIN_API_VERSION.split('.')[0];
  const pluginMajor = target.split('.')[0];

  if (pluginMajor !== coreMajor) {
    throw new Error(
      `Plugin compatibility mismatch for ${metadata.id}: core=${CORE_PLUGIN_API_VERSION}, plugin=${target}`,
    );
  }
}

export function assertNoPluginCollision(
  existing: PluginMetadata[],
  metadata: PluginMetadata,
): void {
  const idCollision = existing.some((plugin) => plugin.id === metadata.id);
  if (idCollision) {
    throw new Error(`Plugin id collision detected: ${metadata.id}`);
  }

  const routeCollision = existing.some((plugin) => plugin.route === metadata.route);
  if (routeCollision) {
    throw new Error(`Plugin route collision detected: ${metadata.route}`);
  }
}
