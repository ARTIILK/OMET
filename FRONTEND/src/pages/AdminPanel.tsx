import React from 'react';
import { usePluginStore } from '../core/plugins/store';
import { listAllMetadata } from '../registry';
import { useAuthStore } from '../core/auth/store';
import { useAuditStore } from '../core/audit/store';
import type { Role, PluginMetadata } from '../types/plugin';
import { ALLOW_MOCK_DATA } from '../core/env';

export const AdminPanel: React.FC = () => {
  const enable = usePluginStore((s) => s.enable);
  const disable = usePluginStore((s) => s.disable);
  const assignRoles = usePluginStore((s) => s.assignRoles);
  const registerPlugin = usePluginStore((s) => s.registerPlugin);
  const isEnabled = usePluginStore((s) => s.isEnabled);
  const user = useAuthStore((s) => s.user);
  const entries = useAuditStore((s) => s.entries);
  const record = useAuditStore((s) => s.record);
  const [available, setAvailable] = React.useState<PluginMetadata[]>([]);

  React.useEffect(() => {
    listAllMetadata().then((m) => setAvailable(m));
  }, []);

  const handleToggle = (id: string) => {
    if (isEnabled(id)) {
      disable(id);
      record({ action: 'plugin_disabled', user: user ?? undefined, details: { id } });
    } else {
      enable(id);
      record({ action: 'plugin_enabled', user: user ?? undefined, details: { id } });
    }
  };

  const handleAssign = (id: string, roles: Role[]) => {
    assignRoles(id, roles);
    record({ action: 'plugin_roles_assigned', user: user ?? undefined, details: { id, roles } });
  };

  const handleMockUpload = () => {
    if (!ALLOW_MOCK_DATA) return;
    // A mock: register a fake plugin metadata entry
    const id = `uploaded_${Date.now()}`;
    const metadata = {
      id,
      name: `Uploaded Plugin ${id}`,
      version: '0.0.1',
      allowedRoles: ['student', 'staff'] as Role[],
      route: id,
      icon: '🔌',
    };
    registerPlugin(metadata, true);
    record({ action: 'plugin_uploaded', user: user ?? undefined, details: { id } });
    setAvailable((s) => [metadata, ...s]);
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold">Admin — Plugins</h2>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-bg-card p-4 rounded">
          <h3 className="font-semibold">Available Plugins</h3>
          <ul className="mt-3 space-y-2">
            {available.map((p) => (
              <li key={p.id} className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-sm text-subtle">{p.version} • {p.id}</div>
                </div>
                <div className="flex items-center gap-2">
                  <select onChange={(e) => handleAssign(p.id, (e.target.value as unknown as Role[]))} defaultValue="">
                    <option value="">Assign roles</option>
                    <option value="student">Student</option>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button onClick={() => handleToggle(p.id)} className="px-3 py-1 rounded border">
                    {isEnabled(p.id) ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {ALLOW_MOCK_DATA && (
            <div className="mt-4">
              <button onClick={handleMockUpload} className="px-4 py-2 bg-primary text-bg-primary rounded">Upload Plugin (mock)</button>
            </div>
          )}
        </div>

        <div className="bg-bg-card p-4 rounded lg:col-span-2">
          <h3 className="font-semibold">Active Users</h3>
          <div className="mt-3">
            <div className="text-sm">Currently signed in:</div>
            <div className="mt-2 font-medium">{user ? `${user.name} (${user.role})` : 'No active user'}</div>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold">Audit Log</h4>
            <div className="mt-2 max-h-48 overflow-auto">
              {entries.map((e) => (
                <div key={e.id} className="p-2 border-b border-bg-tertiary text-sm">
                  <div className="text-subtle">{new Date(e.timestamp).toLocaleString()}</div>
                  <div className="font-medium">{e.action}</div>
                  <div className="text-subtle">{JSON.stringify(e.details)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
