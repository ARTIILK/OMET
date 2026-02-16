import { describe, it, expect, beforeEach } from 'vitest';
import { usePluginStore } from './store';
import type { Role } from '../../types/plugin';

describe('plugin store', () => {
  beforeEach(() => {
    // reset store registry
    usePluginStore.setState({ registry: {} });
  });

  it('registers, enables and disables plugin', () => {
    const meta = { id: 'p1', name: 'P1', version: '1.0.0', allowedRoles: ['student'] as Role[], route: 'p1' };
    usePluginStore.getState().registerPlugin(meta, false);
    expect(usePluginStore.getState().isEnabled('p1')).toBe(false);

    usePluginStore.getState().enable('p1');
    expect(usePluginStore.getState().isEnabled('p1')).toBe(true);

    usePluginStore.getState().disable('p1');
    expect(usePluginStore.getState().isEnabled('p1')).toBe(false);
  });
});
