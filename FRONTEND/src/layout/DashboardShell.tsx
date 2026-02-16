import React from 'react';
import { Link, Routes, Route, useNavigate, useParams } from 'react-router-dom';
import { listPluginRouteEntries, getRouteEntry, type PluginRouteEntry } from '../registry';
import { useAuthStore } from '../core/auth/store';
import { hasRole } from '../core/rbac/roles';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { SuspenseLoader } from '../components/SuspenseLoader';

const PluginMount: React.FC<{ loader: PluginRouteEntry['loader'] }> = ({ loader }) => {
  const Comp = React.useMemo(() => React.lazy(loader), [loader]);

  return (
    <ErrorBoundary>
      <React.Suspense fallback={<SuspenseLoader message="Rendering plugin..." />}>
        <Comp />
      </React.Suspense>
    </ErrorBoundary>
  );
};

export const DashboardShell: React.FC = () => {
  const [plugins, setPlugins] = React.useState<PluginRouteEntry[]>([]);
  const [open, setOpen] = React.useState(true);
  const userRole = useAuthStore((s) => s.user?.role);
  const userName = useAuthStore((s) => s.user?.name);
  const navigate = useNavigate();

  React.useEffect(() => {
    listPluginRouteEntries().then((entries) => setPlugins(entries));
  }, []);

  React.useEffect(() => {
    if (plugins.length === 0) return;

    const first = plugins.find((entry) => hasRole(userRole, entry.metadata.allowedRoles));
    if (first) {
      navigate(`/dashboard/plugins/${first.route}`);
    }
  }, [plugins, userRole, navigate]);

  return (
    <div className="min-h-screen flex bg-bg-primary text-text-primary">
      <aside className={`w-64 bg-bg-secondary border-r border-bg-tertiary transition-all ${open ? 'translate-x-0' : '-translate-x-64'}`}>
        <div className="p-4 flex items-center justify-between">
          <div className="text-lg font-bold">TestPlatform</div>
          <button onClick={() => setOpen((s) => !s)} aria-label="Toggle sidebar">
            {open ? '◀' : '▶'}
          </button>
        </div>

        <nav className="p-4">
          <div className="mb-4 text-xs text-subtle">Plugins</div>
          <ul className="space-y-2">
            {plugins
              .filter((entry) => !entry.parentPluginId)
              .map((entry) => {
                const subPlugins = plugins.filter((item) => item.parentPluginId === entry.pluginId);

                return (
                  <li key={entry.pluginId}>
                    <PluginNavItem entry={entry} />
                    {subPlugins.length > 0 && (
                      <ul className="pl-4 mt-1 space-y-1 border-l border-bg-tertiary">
                        {subPlugins.map((subPlugin) => (
                          <li key={subPlugin.pluginId}>
                            <PluginNavItem entry={subPlugin} compact />
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
          </ul>
        </nav>

        <div className="mt-auto p-4 text-sm text-subtle">
          <div>Signed in as</div>
          <div className="font-semibold">{userName ?? 'Guest'}</div>
        </div>
      </aside>

      <main className="flex-1 p-6">
        <div key="content">
          <React.Suspense fallback={<SuspenseLoader message="Loading dashboard route..." />}>
            <Routes>
              <Route path="/plugins/*" element={<PluginRouteWrapper />} />
              <Route index element={<div className="p-4">Select a plugin from the sidebar</div>} />
            </Routes>
          </React.Suspense>
        </div>
      </main>
    </div>
  );
};

const PluginNavItem: React.FC<{ entry: PluginRouteEntry; compact?: boolean }> = ({ entry, compact = false }) => {
  const role = useAuthStore((s) => s.user?.role);

  if (hasRole(role, entry.metadata.allowedRoles)) {
    return (
      <Link className={`block rounded hover:bg-bg-tertiary ${compact ? 'text-sm px-2 py-1' : 'px-3 py-2'}`} to={`/dashboard/plugins/${entry.route}`}>
        <div className="flex items-center gap-2">
          <span className="text-sm">{entry.metadata.name}</span>
        </div>
      </Link>
    );
  }

  return <div className={`opacity-50 rounded ${compact ? 'text-sm px-2 py-1' : 'px-3 py-2'}`}>{entry.metadata.name}</div>;
};

function PluginRouteWrapper() {
  const params = useParams();
  const role = useAuthStore((s) => s.user?.role);
  const route = params['*'] ?? '';
  const [entry, setEntry] = React.useState<PluginRouteEntry | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    getRouteEntry(route)
      .then((resolved) => {
        if (!active) return;
        setEntry(resolved);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setEntry(null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [route]);

  if (loading) {
    return <SuspenseLoader message="Validating plugin access..." />;
  }

  if (!entry) {
    return <div className="p-4 rounded border border-red-400/40 bg-red-100/20">Plugin not found.</div>;
  }

  if (!hasRole(role, entry.metadata.allowedRoles)) {
    return <div className="p-4 rounded border border-red-400/40 bg-red-100/20">Access denied for this plugin.</div>;
  }

  return <PluginMount loader={entry.loader} />;
}
