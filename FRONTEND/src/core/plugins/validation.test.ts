import { describe, it, expect } from 'vitest';
import {
  assertNoPluginCollision,
  assertPluginCompatibility,
  assertValidPluginMetadata,
} from './validation';

describe('plugin metadata validation', () => {
  it('accepts valid metadata', () => {
    expect(() => {
      assertValidPluginMetadata({
        id: 'plugin-a',
        name: 'Plugin A',
        version: '1.0.0',
        apiVersion: '1.0.0',
        allowedRoles: ['student'],
        route: 'plugin-a',
      });
    }).not.toThrow();
  });

  it('rejects invalid role values', () => {
    expect(() => {
      assertValidPluginMetadata({
        id: 'plugin-b',
        name: 'Plugin B',
        version: '1.0.0',
        allowedRoles: ['superuser' as never],
        route: 'plugin-b',
      });
    }).toThrow();
  });

  it('rejects collisions by id or route', () => {
    const existing = [
      {
        id: 'plugin-a',
        name: 'Plugin A',
        version: '1.0.0',
        allowedRoles: ['student'],
        route: 'plugin-a',
      },
    ];

    expect(() => {
      assertNoPluginCollision(existing, {
        id: 'plugin-a',
        name: 'Plugin C',
        version: '1.0.0',
        allowedRoles: ['student'],
        route: 'plugin-c',
      });
    }).toThrow();
  });

  it('rejects incompatible major api versions', () => {
    expect(() => {
      assertPluginCompatibility({
        id: 'plugin-c',
        name: 'Plugin C',
        version: '1.0.0',
        apiVersion: '2.0.0',
        allowedRoles: ['student'],
        route: 'plugin-c',
      });
    }).toThrow();
  });
});
