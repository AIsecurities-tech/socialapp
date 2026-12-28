"use client";

import { useCallback, useEffect, useState } from "react";
import { VerifiedBadge } from "@socialapp/design-system";
import { adminApi, AdminApiError } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Provider { id: string; name: string; apiKeyEnvVar: string | null; priority: number; costPerUnit: string; isActive: boolean; isConfigured: boolean; capabilities: string[]; latestHealth: { requests: number; errors: number; windowStart: string; avgLatencyMs: number } | null; }
interface Capability { id: string; name: string; }
interface Model { id: string; name: string; providerId: string; provider: Provider; isActive: boolean; capability: string; modelCapabilities: { capabilityId: string; capability: Capability }[]; }
interface Feature { key: string; description: string | null; isActive: boolean; capabilities: { capabilityId: string; capability: Capability }[]; }

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [capabilities] = useState<Capability[]>([
    { id: "TEXT_GEN", name: "Text Generation" }, { id: "JSON_MODE", name: "JSON Mode" }, { id: "VISION", name: "Vision" }, { id: "IMAGE_GEN", name: "Image Generation" }, { id: "VIDEO_GEN", name: "Video Generation" }, { id: "VOICE_GEN", name: "Voice Generation" }
  ]);
  const [activeTab, setActiveTab] = useState<"providers" | "models" | "features">("providers");

  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const [message, setMessage] = useState<Record<string, string>>({});

  const [modelForm, setModelForm] = useState({ providerId: "", name: "", capability: "TEXT", isActive: true, caps: [] as string[] });
  const [featureForm, setFeatureForm] = useState({ key: "", description: "", isActive: true, caps: [] as string[] });

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [providerData, modelsData, featuresData, sessionData] = await Promise.all([
        adminApi<{ providers: Provider[] }>("/api/providers"),
        adminApi<{ models: Model[] }>("/api/models"),
        adminApi<{ features: Feature[] }>("/api/features"),
        adminApi<{ admin: { role: string } }>("/api/auth/me"),
      ]);
      setProviders(providerData.providers);
      setModels(modelsData.models);
      setFeatures(featuresData.features);
      setCanManage(sessionData.admin.role === "SUPER_ADMIN");

      setModelForm(curr => ({ ...curr, providerId: curr.providerId || providerData.providers[0]?.id || "" }));
    } catch (caught) { 
      setError(caught instanceof Error ? caught.message : "Data could not be loaded."); 
    }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function toggleActive(provider: Provider) {
    if (!canManage) return;
    setAction(`toggle:${provider.id}`); setError(null);
    try {
      await adminApi(`/api/providers/${provider.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !provider.isActive }) });
      await load();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Provider state could not be changed."); }
    finally { setAction(null); }
  }

  async function testProvider(provider: Provider) {
    if (!canManage) return;
    setAction(`test:${provider.id}`); setError(null); setMessage((current) => ({ ...current, [provider.id]: "Testing live connection…" }));
    try {
      const result = await adminApi<{ ok: boolean; latencyMs?: number; error?: string }>(`/api/providers/${provider.id}/test`, { method: "POST" });
      setMessage((current) => ({ ...current, [provider.id]: result.ok ? `Verified in ${result.latencyMs ?? 0}ms` : result.error ?? "Connection failed" }));
      await load();
    } catch (caught) { setMessage((current) => ({ ...current, [provider.id]: caught instanceof Error ? caught.message : "Connection failed safely." })); }
    finally { setAction(null); }
  }

  async function saveModel(event: React.FormEvent) {
    event.preventDefault(); setNotice(null); setAction("saving_model");
    try {
      await adminApi("/api/models", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        providerId: modelForm.providerId, name: modelForm.name, capability: modelForm.capability, isActive: modelForm.isActive, capabilities: modelForm.caps
      }) });
      setNotice({ message: "Model created.", tone: "success" });
      setModelForm({ ...modelForm, name: "", caps: [] });
      await load();
    } catch (caught) { setNotice({ message: caught instanceof AdminApiError ? caught.detail : "Model could not be saved.", tone: "error" }); }
    finally { setAction(null); }
  }

  async function saveFeature(event: React.FormEvent) {
    event.preventDefault(); setNotice(null); setAction("saving_feature");
    try {
      await adminApi("/api/features", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        key: featureForm.key, description: featureForm.description, isActive: featureForm.isActive, capabilities: featureForm.caps
      }) });
      setNotice({ message: "Feature created.", tone: "success" });
      setFeatureForm({ key: "", description: "", isActive: true, caps: [] });
      await load();
    } catch (caught) { setNotice({ message: caught instanceof AdminApiError ? caught.detail : "Feature could not be saved.", tone: "error" }); }
    finally { setAction(null); }
  }

  const selectClass = "mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm";
  const inputClass = "mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-mono";

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader eyebrow="AI platform" title="AI Providers & Models" description="Registered adapters, environment-managed credentials, and capability requirements for features." />
      
      {!canManage && !loading && <p className="mt-3 text-xs text-warning">Read-only access. Changes require SUPER_ADMIN.</p>}

      <div className="mt-6 flex gap-4 border-b border-white/10 pb-4">
        <button onClick={() => { setActiveTab("providers"); setNotice(null); }} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "providers" ? "bg-accent text-white" : "bg-white/5 hover:bg-white/10 text-white/70"}`}>Providers</button>
        <button onClick={() => { setActiveTab("models"); setNotice(null); }} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "models" ? "bg-accent text-white" : "bg-white/5 hover:bg-white/10 text-white/70"}`}>Models</button>
        <button onClick={() => { setActiveTab("features"); setNotice(null); }} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "features" ? "bg-accent text-white" : "bg-white/5 hover:bg-white/10 text-white/70"}`}>Features & Capabilities</button>
      </div>

      {notice && <div className="mt-6"><PanelNotice message={notice.message} tone={notice.tone} /></div>}
      {error && <div className="mt-6"><PanelError message={error} onRetry={() => void load()} /></div>}

      {loading ? <div className="mt-8"><PanelLoading label="Loading configuration" /></div> : activeTab === "providers" ? (
        <>
          {providers.length === 0 ? <div className="mt-8 rounded-xl border border-white/10 p-8 text-center text-sm text-ink-muted">No registered providers.</div> : (
          <div className="mt-8 overflow-x-auto rounded-xl border border-white/10">
            <table className="min-w-[900px] w-full text-left text-sm"><caption className="sr-only">Registered AI providers and health status</caption><thead className="bg-white/5 text-xs text-ink-muted"><tr><th scope="col" className="p-3">Provider</th><th scope="col" className="p-3">Priority</th><th scope="col" className="p-3">Cost/unit</th><th scope="col" className="p-3">Routing</th><th scope="col" className="p-3">Connection</th><th scope="col" className="p-3">Actions</th></tr></thead>
            <tbody>{providers.map((provider) => { const verified = Boolean(provider.latestHealth && provider.latestHealth.requests > 0 && provider.latestHealth.errors === 0); return <tr key={provider.id} className="border-t border-white/10 align-top"><td className="p-3"><p className="font-semibold text-ink">{provider.name}</p><p className="mt-1 font-mono text-xs text-ink-muted">{provider.apiKeyEnvVar ?? "No env key"}</p></td><td className="p-3">{provider.priority}</td><td className="p-3">${Number(provider.costPerUnit).toFixed(6)}</td><td className="p-3"><button type="button" disabled={!canManage || action === `toggle:${provider.id}`} onClick={() => void toggleActive(provider)} className={`rounded-full px-2.5 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${provider.isActive ? "bg-success/15 text-green-300" : "bg-white/10 text-ink-muted"}`}>{provider.isActive ? "Active" : "Disabled"}</button></td><td className="p-3">{verified ? <VerifiedBadge label="Connection verified" className="border-green-400/30 bg-success/15 text-green-200" /> : <span className={`text-xs ${provider.isConfigured ? "text-warning" : "text-ink-muted"}`}>{provider.isConfigured ? "Configured, not verified" : "Not configured"}</span>}{message[provider.id] && <p aria-live="polite" className="mt-2 max-w-48 text-xs text-ink-muted">{message[provider.id]}</p>}</td><td className="p-3"><button type="button" disabled={!canManage || !provider.isConfigured || action === `test:${provider.id}`} onClick={() => void testProvider(provider)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40">{action === `test:${provider.id}` ? "Testing…" : "Run live test"}</button></td></tr>; })}</tbody></table>
          </div>
          )}
          <p className="mt-5 text-xs leading-5 text-ink-muted">Credential values are not accepted or returned here. Backend handles them strictly through environment references.</p>
        </>
      ) : activeTab === "models" ? (
        <>
          <section className="mt-8">
            <h2 className="font-display text-xl font-semibold">Register a Model</h2>
            <form onSubmit={saveModel} className="card-surface mt-4 grid gap-4 p-5 lg:grid-cols-2">
              <label className="block"><span className="text-sm font-medium">Provider</span>
                <select required value={modelForm.providerId} onChange={(e) => setModelForm({...modelForm, providerId: e.target.value})} className={selectClass}>
                  {providers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="block"><span className="text-sm font-medium">Model Name</span><input required value={modelForm.name} onChange={(e) => setModelForm({...modelForm, name: e.target.value})} className={inputClass} placeholder="gpt-4o" /></label>
              <label className="block"><span className="text-sm font-medium">Primary Modality</span>
                <select required value={modelForm.capability} onChange={(e) => setModelForm({...modelForm, capability: e.target.value})} className={selectClass}>
                  <option value="TEXT">Text</option><option value="IMAGE">Image</option><option value="VISION">Vision</option><option value="VIDEO">Video</option><option value="VOICE">Voice</option>
                </select>
              </label>
              <div className="block">
                <span className="text-sm font-medium mb-2 block">Granular Capabilities</span>
                <div className="flex flex-wrap gap-2">
                  {capabilities.map(cap => (
                    <label key={cap.id} className="flex items-center gap-1.5 text-xs p-1.5 border border-white/10 rounded bg-white/5 cursor-pointer hover:bg-white/10">
                      <input type="checkbox" checked={modelForm.caps.includes(cap.id)} onChange={(e) => {
                        const next = e.target.checked ? [...modelForm.caps, cap.id] : modelForm.caps.filter(c => c !== cap.id);
                        setModelForm({...modelForm, caps: next});
                      }} /> {cap.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-2 flex justify-end">
                <button type="submit" disabled={!canManage || action === "saving_model" || !modelForm.name} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45">
                  {action === "saving_model" ? "Saving…" : "Save model"}
                </button>
              </div>
            </form>
          </section>
          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold">Configured Models</h2>
            {models.length === 0 ? <p className="mt-4 text-sm text-ink-muted">No models configured.</p> : (
              <DataTable columns={["Provider", "Name", "Modality", "Capabilities", "Status"]} caption="Models" minWidth={600}>
                {models.map((m) => (
                  <tr key={m.id} className="border-t border-white/10">
                    <th scope="row" className="p-3 font-medium">{m.provider.name}</th>
                    <td className="p-3 text-ink-muted font-mono text-xs">{m.name}</td>
                    <td className="p-3 text-xs">{m.capability}</td>
                    <td className="p-3 text-xs text-ink-muted">{m.modelCapabilities.map(c => c.capability.name).join(", ")}</td>
                    <td className="p-3"><StatusPill value={m.isActive ? "active" : "inactive"} tone={m.isActive ? "ok" : "muted"} /></td>
                  </tr>
                ))}
              </DataTable>
            )}
          </section>
        </>
      ) : activeTab === "features" ? (
        <>
          <section className="mt-8">
            <h2 className="font-display text-xl font-semibold">Define a Feature</h2>
            <form onSubmit={saveFeature} className="card-surface mt-4 grid gap-4 p-5 lg:grid-cols-2">
              <label className="block"><span className="text-sm font-medium">Feature Key</span><input required value={featureForm.key} onChange={(e) => setFeatureForm({...featureForm, key: e.target.value})} className={inputClass} placeholder="social.post.generate" /></label>
              <label className="block"><span className="text-sm font-medium">Description</span><input value={featureForm.description} onChange={(e) => setFeatureForm({...featureForm, description: e.target.value})} className={inputClass} placeholder="Generates social media content" /></label>
              <div className="block lg:col-span-2">
                <span className="text-sm font-medium mb-2 block">Required Capabilities (Models MUST have these)</span>
                <div className="flex flex-wrap gap-2">
                  {capabilities.map(cap => (
                    <label key={cap.id} className="flex items-center gap-1.5 text-xs p-1.5 border border-white/10 rounded bg-white/5 cursor-pointer hover:bg-white/10">
                      <input type="checkbox" checked={featureForm.caps.includes(cap.id)} onChange={(e) => {
                        const next = e.target.checked ? [...featureForm.caps, cap.id] : featureForm.caps.filter(c => c !== cap.id);
                        setFeatureForm({...featureForm, caps: next});
                      }} /> {cap.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-2 flex justify-end">
                <button type="submit" disabled={!canManage || action === "saving_feature" || !featureForm.key} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45">
                  {action === "saving_feature" ? "Saving…" : "Save feature"}
                </button>
              </div>
            </form>
          </section>
          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold">System Features</h2>
            {features.length === 0 ? <p className="mt-4 text-sm text-ink-muted">No features configured.</p> : (
              <DataTable columns={["Key", "Description", "Required Capabilities", "Status"]} caption="Features" minWidth={600}>
                {features.map((f) => (
                  <tr key={f.key} className="border-t border-white/10">
                    <th scope="row" className="p-3 font-medium font-mono text-xs">{f.key}</th>
                    <td className="p-3 text-ink-muted text-xs">{f.description ?? "—"}</td>
                    <td className="p-3 text-xs text-ink-muted">{f.capabilities.map(c => c.capability.name).join(", ")}</td>
                    <td className="p-3"><StatusPill value={f.isActive ? "active" : "inactive"} tone={f.isActive ? "ok" : "muted"} /></td>
                  </tr>
                ))}
              </DataTable>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
