import type { PluginMetadata, Role } from '../../types/plugin';
import { useAuthStore } from '../auth/store';

export function hasRole(role: Role | undefined, allowedRoles: Role[]): boolean {
  if (!role) return false;
  return allowedRoles.includes(role);
}

export function canAccess(metadata: PluginMetadata): boolean {
  const user = useAuthStore.getState().user;
  if (!user) return false;
  return hasRole(user.role as Role, metadata.allowedRoles);
}
