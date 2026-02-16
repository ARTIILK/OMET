import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from './auth/store';
import { hasRole } from './rbac/roles';
import { usePluginStore } from './plugins/store';

describe('security integration', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null });
    usePluginStore.setState({ registry: {} });
  });

  it('blocks role access escalation attempt from student to admin', () => {
    useAuthStore.getState().login(
      {
        id: 'student-1',
        name: 'Student User',
        email: 'student@example.com',
        role: 'student',
      },
      'mock-token',
      false,
    );

    const userRole = useAuthStore.getState().user?.role;
    expect(hasRole(userRole, ['admin'])).toBe(false);
    expect(useAuthStore.getState().is('admin')).toBe(false);
  });

  it('rejects malicious plugin injection with colliding route', () => {
    usePluginStore.getState().registerPlugin(
      {
        id: 'safe-plugin',
        name: 'Safe Plugin',
        version: '1.0.0',
        allowedRoles: ['student'],
        route: 'safe-plugin',
      },
      true,
    );

    expect(() => {
      usePluginStore.getState().registerPlugin(
        {
          id: 'evil-plugin',
          name: 'Evil Plugin',
          version: '1.0.0',
          allowedRoles: ['admin'],
          route: 'safe-plugin',
        },
        true,
      );
    }).toThrow();
  });
});
