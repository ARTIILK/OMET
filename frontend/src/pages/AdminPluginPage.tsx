import { FormEvent, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import { usePluginStore } from "../state/pluginStore";
import api from "../utils/api";

function AdminPluginPage() {
  const user = useAuthStore((state) => state.user);
  const plugins = usePluginStore((state) => state.plugins);
  const isLoading = usePluginStore((state) => state.isLoading);
  const fetchPlugins = usePluginStore((state) => state.fetchPlugins);
  const activatePlugin = usePluginStore((state) => state.activatePlugin);
  const deactivatePlugin = usePluginStore((state) => state.deactivatePlugin);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [version, setVersion] = useState("1.0.0");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    void fetchPlugins().catch(() => {
      setError("Unable to load plugins.");
    });
  }, [fetchPlugins]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "ADMIN") {
    return <Navigate to="/dashboard" replace />;
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await api.post("plugins/", {
        name,
        slug,
        description,
        version,
      });
      setName("");
      setSlug("");
      setDescription("");
      setVersion("1.0.0");
      await fetchPlugins();
    } catch (requestError: any) {
      const detail = requestError?.response?.data;
      if (typeof detail === "string") {
        setError(detail);
      } else if (detail?.slug?.[0]) {
        setError(detail.slug[0]);
      } else {
        setError("Unable to create plugin.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const togglePlugin = async (currentSlug: string, isActive: boolean) => {
    setError("");
    try {
      if (isActive) {
        await deactivatePlugin(currentSlug);
      } else {
        await activatePlugin(currentSlug);
      }
    } catch {
      setError("Plugin activation update failed.");
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <h1 className="text-3xl font-bold">Plugin Admin</h1>
      <p className="mt-3 text-slate-700">Register plugins and toggle activation state.</p>

      <form className="mt-8 grid gap-3 rounded-lg border p-4" onSubmit={handleCreate}>
        <h2 className="text-xl font-semibold">Create Plugin</h2>
        <input
          className="rounded-md border border-slate-300 px-3 py-2"
          placeholder="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />
        <input
          className="rounded-md border border-slate-300 px-3 py-2"
          placeholder="slug-in-lowercase"
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          required
        />
        <input
          className="rounded-md border border-slate-300 px-3 py-2"
          placeholder="Version"
          value={version}
          onChange={(event) => setVersion(event.target.value)}
        />
        <textarea
          className="rounded-md border border-slate-300 px-3 py-2"
          placeholder="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={submitting}
          className="w-fit rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-60"
        >
          {submitting ? "Creating..." : "Create Plugin"}
        </button>
      </form>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">Registered Plugins</h2>
        {isLoading ? <p className="mt-3 text-slate-600">Loading plugins...</p> : null}
        {!isLoading && plugins.length === 0 ? (
          <p className="mt-3 text-slate-600">No plugins registered yet.</p>
        ) : null}
        <div className="mt-4 grid gap-4">
          {plugins.map((plugin) => (
            <article key={plugin.slug} className="rounded-lg border p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold">{plugin.name}</h3>
                  <p className="text-sm text-slate-600">
                    {plugin.slug} • v{plugin.version}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void togglePlugin(plugin.slug, plugin.is_active)}
                  className="rounded-md bg-slate-900 px-3 py-2 text-sm text-white"
                >
                  {plugin.is_active ? "Deactivate" : "Activate"}
                </button>
              </div>
              <p className="mt-3 text-slate-700">{plugin.description || "No description."}</p>
              <p className="mt-2 text-xs text-slate-500">
                Status: {plugin.is_active ? "Active" : "Inactive"}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default AdminPluginPage;
