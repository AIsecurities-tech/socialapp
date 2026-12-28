"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminApiError, adminApi } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Provider { id: string; name: string; isActive: boolean; apiKeyEnvVar: string | null; }
interface Capability { id: string; name: string; }
interface Model { id: string; name: string; providerId: string; provider: Provider; isActive: boolean; modelCapabilities: { capabilityId: string; capability: Capability }[]; }
interface QualityTier { id: string; name: string; description: string | null; level: number; isActive: boolean; }
interface Feature { key: string; description: string | null; isActive: boolean; capabilities: { capabilityId: string; capability: Capability }[]; }
interface RoutingPolicy { qualityTierId: string; featureKey: string; primaryModelId: string; fallbackModelId: string | null; primaryModel: Model; fallbackModel: Model | null; qualityTier: QualityTier; }
interface WorkspaceOverride { workspaceId: string; featureKey: string; qualityTierId: string | null; modelId: string | null; reason: string | null; qualityTier: QualityTier | null; model: Model | null; workspace: { name: string; }; }

interface RoutingResponse { policies: RoutingPolicy[]; qualityTiers: QualityTier[]; features: Feature[]; models: Model[]; }
interface OverridesResponse { overrides: WorkspaceOverride[]; }

export default function RoutingPage() {
  const [data, setData] = useState<RoutingResponse | null>(null);
  const [overridesData, setOverridesData] = useState<WorkspaceOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"policies" | "overrides">("policies");

  const [form, setForm] = useState({ qualityTierId: "", featureKey: "", primaryModelId: "", fallbackModelId: "" });
  const [overrideForm, setOverrideForm] = useState({ workspaceId: "", featureKey: "", qualityTierId: "", modelId: "", reason: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payload, overridesPayload] = await Promise.all([
        adminApi<RoutingResponse>("/api/routing-v2"),
        adminApi<OverridesResponse>("/api/workspace-overrides")
      ]);
      setData(payload);
      setOverridesData(overridesPayload.overrides);
      setForm((current) => ({
        ...current,
        qualityTierId: current.qualityTierId || payload.qualityTiers[0]?.id || "",
        featureKey: current.featureKey || payload.features[0]?.key || "",
        primaryModelId: current.primaryModelId || payload.models[0]?.id || "",
      }));
      setOverrideForm((current) => ({
        ...current,
        featureKey: current.featureKey || payload.features[0]?.key || "",
        qualityTierId: current.qualityTierId || "",
        modelId: current.modelId || "",
      }));
    } catch (caught) {
      setError(caught instanceof AdminApiError ? caught.detail : "Routing rules could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function savePolicy(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await adminApi("/api/routing-v2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qualityTierId: form.qualityTierId,
          featureKey: form.featureKey,
          primaryModelId: form.primaryModelId,
          fallbackModelId: form.fallbackModelId || null,
        }),
      });
      setNotice({ message: "Routing policy saved.", tone: "success" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The policy could not be saved.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function saveOverride(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await adminApi("/api/workspace-overrides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: overrideForm.workspaceId,
          featureKey: overrideForm.featureKey,
          qualityTierId: overrideForm.qualityTierId || null,
          modelId: overrideForm.modelId || null,
          reason: overrideForm.reason || null,
        }),
      });
      setNotice({ message: "Workspace override saved.", tone: "success" });
      setOverrideForm({ ...overrideForm, workspaceId: "", reason: "" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof AdminApiError ? caught.detail : "The override could not be saved.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  function editPolicy(policy: RoutingPolicy) {
    setForm({
      qualityTierId: policy.qualityTierId,
      featureKey: policy.featureKey,
      primaryModelId: policy.primaryModelId,
      fallbackModelId: policy.fallbackModelId ?? "",
    });
    setNotice(null);
  }

  function editOverride(override: WorkspaceOverride) {
    setOverrideForm({
      workspaceId: override.workspaceId,
      featureKey: override.featureKey,
      qualityTierId: override.qualityTierId ?? "",
      modelId: override.modelId ?? "",
      reason: override.reason ?? "",
    });
    setNotice(null);
  }

  const selectClass = "mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm";
  const inputClass = "mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-mono";

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <PanelHeader
        eyebrow="AI platform"
        title="AI routing (V2)"
        description="Configure strict Quality Tier → Feature → Model routing with capability checking and fallback support, or override routing for specific workspaces."
      />
      
      <div className="mt-6 flex gap-4 border-b border-white/10 pb-4">
        <button
          onClick={() => { setActiveTab("policies"); setNotice(null); }}
          className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "policies" ? "bg-accent text-white" : "bg-white/5 hover:bg-white/10 text-white/70"}`}
        >
          Routing Policies
        </button>
        <button
          onClick={() => { setActiveTab("overrides"); setNotice(null); }}
          className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "overrides" ? "bg-accent text-white" : "bg-white/5 hover:bg-white/10 text-white/70"}`}
        >
          Workspace Overrides
        </button>
      </div>

      {notice && <div className="mt-6"><PanelNotice message={notice.message} tone={notice.tone} /></div>}
      {error && <div className="mt-6"><PanelError message={error} onRetry={() => void load()} /></div>}

      {loading ? (
        <div className="mt-8"><PanelLoading label="Loading routing configuration" /></div>
      ) : data && activeTab === "policies" ? (
        <>
          <section aria-label="Routing summary" className="mt-8 grid gap-4 sm:grid-cols-3">
            <Metric label="Policies configured" value={data.policies.length} />
            <Metric label="Quality Tiers" value={data.qualityTiers.length} />
            <Metric label="Available Models" value={data.models.length} />
          </section>

          <section aria-labelledby="edit-policy-title" className="mt-10">
            <h2 id="edit-policy-title" className="font-display text-xl font-semibold">
              Set a routing policy
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Map a Quality Tier and Feature to a specific Primary Model. Only models with the capabilities required by the Feature are valid.
            </p>
            <form onSubmit={savePolicy} className="card-surface mt-4 grid gap-4 p-5 lg:grid-cols-4 lg:items-end">
              <label className="block">
                <span className="text-sm font-medium">Quality Tier</span>
                <select required value={form.qualityTierId} onChange={(event) => setForm({ ...form, qualityTierId: event.target.value })} className={selectClass}>
                  {data.qualityTiers.map((tier) => (
                    <option key={tier.id} value={tier.id}>{tier.name} (Lvl {tier.level})</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium">Feature</span>
                <select required value={form.featureKey} onChange={(event) => setForm({ ...form, featureKey: event.target.value })} className={selectClass}>
                  {data.features.map((feature) => (
                    <option key={feature.key} value={feature.key}>{feature.key}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium">Primary Model</span>
                <select required value={form.primaryModelId} onChange={(event) => setForm({ ...form, primaryModelId: event.target.value })} className={selectClass}>
                  {data.models.map((model) => (
                    <option key={model.id} value={model.id}>{model.provider.name} - {model.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium">Fallback Model</span>
                <select value={form.fallbackModelId} onChange={(event) => setForm({ ...form, fallbackModelId: event.target.value })} className={selectClass}>
                  <option value="">None</option>
                  {data.models.filter(m => m.id !== form.primaryModelId).map((model) => (
                    <option key={model.id} value={model.id}>{model.provider.name} - {model.name}</option>
                  ))}
                </select>
              </label>
              <div className="lg:col-span-4 lg:flex lg:justify-end">
                <button type="submit" disabled={saving || !form.qualityTierId || !form.featureKey || !form.primaryModelId} className="w-full rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45 lg:w-auto">
                  {saving ? "Saving…" : "Save policy"}
                </button>
              </div>
            </form>
          </section>

          <section aria-labelledby="policies-title" className="mt-10">
            <h2 id="policies-title" className="font-display text-xl font-semibold">Current policies</h2>
            {data.policies.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">No explicit routing policies exist.</p>
            ) : (
              <DataTable columns={["Tier", "Feature", "Primary", "Fallback", ""]} caption="Routing policies" minWidth={860}>
                {data.policies.map((policy) => (
                  <tr key={`${policy.qualityTierId}-${policy.featureKey}`} className="border-t border-white/10">
                    <th scope="row" className="p-3 font-medium">{policy.qualityTier.name}</th>
                    <td className="p-3 text-ink-muted">{policy.featureKey}</td>
                    <td className="p-3">
                      {policy.primaryModel.name} <span className="text-xs text-white/50">({policy.primaryModel.provider.name})</span>
                    </td>
                    <td className="p-3 text-ink-muted">
                      {policy.fallbackModel ? `${policy.fallbackModel.name} (${policy.fallbackModel.provider.name})` : "—"}
                    </td>
                    <td className="p-3">
                      <button type="button" onClick={() => editPolicy(policy)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10">Edit</button>
                    </td>
                  </tr>
                ))}
              </DataTable>
            )}
          </section>
        </>
      ) : data && activeTab === "overrides" ? (
        <>
           <section aria-labelledby="edit-override-title" className="mt-10">
            <h2 id="edit-override-title" className="font-display text-xl font-semibold">
              Set a Workspace Override
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Override a Feature for a specific workspace to use a strict model or tier. Still respects capability bounds.
            </p>
            <form onSubmit={saveOverride} className="card-surface mt-4 grid gap-4 p-5 lg:grid-cols-3 lg:items-end">
              <label className="block">
                <span className="text-sm font-medium">Workspace ID</span>
                <input required value={overrideForm.workspaceId} onChange={(e) => setOverrideForm({...overrideForm, workspaceId: e.target.value})} className={inputClass} placeholder="ws_..." />
              </label>
              <label className="block">
                <span className="text-sm font-medium">Feature</span>
                <select required value={overrideForm.featureKey} onChange={(event) => setOverrideForm({ ...overrideForm, featureKey: event.target.value })} className={selectClass}>
                  {data.features.map((feature) => (
                    <option key={feature.key} value={feature.key}>{feature.key}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium">Reason</span>
                <input value={overrideForm.reason} onChange={(e) => setOverrideForm({...overrideForm, reason: e.target.value})} className={inputClass} placeholder="Beta user, testing..." />
              </label>
              <label className="block">
                <span className="text-sm font-medium">Override Quality Tier</span>
                <select value={overrideForm.qualityTierId} onChange={(event) => setOverrideForm({ ...overrideForm, qualityTierId: event.target.value, modelId: "" })} className={selectClass}>
                  <option value="">None (Use Model Override)</option>
                  {data.qualityTiers.map((tier) => (
                    <option key={tier.id} value={tier.id}>{tier.name}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium">Override Model</span>
                <select disabled={!!overrideForm.qualityTierId} value={overrideForm.modelId} onChange={(event) => setOverrideForm({ ...overrideForm, modelId: event.target.value })} className={selectClass}>
                  <option value="">None (Use Tier Override)</option>
                  {data.models.map((model) => (
                    <option key={model.id} value={model.id}>{model.provider.name} - {model.name}</option>
                  ))}
                </select>
              </label>
              <div className="lg:col-span-3 lg:flex lg:justify-end">
                <button type="submit" disabled={saving || !overrideForm.workspaceId || !overrideForm.featureKey || (!overrideForm.qualityTierId && !overrideForm.modelId)} className="w-full rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45 lg:w-auto">
                  {saving ? "Saving…" : "Save override"}
                </button>
              </div>
            </form>
          </section>

          <section aria-labelledby="overrides-title" className="mt-10">
            <h2 id="overrides-title" className="font-display text-xl font-semibold">Active Overrides</h2>
            {overridesData.length === 0 ? (
              <p className="mt-4 text-sm text-ink-muted">No explicit workspace overrides exist.</p>
            ) : (
              <DataTable columns={["Workspace", "Feature", "Override Target", "Reason", ""]} caption="Workspace Overrides" minWidth={860}>
                {overridesData.map((override) => (
                  <tr key={`${override.workspaceId}-${override.featureKey}`} className="border-t border-white/10">
                    <th scope="row" className="p-3 font-medium font-mono text-xs">{override.workspaceId}<br/><span className="text-white/50">{override.workspace.name}</span></th>
                    <td className="p-3 text-ink-muted">{override.featureKey}</td>
                    <td className="p-3">
                      {override.qualityTier ? `Tier: ${override.qualityTier.name}` : override.model ? `Model: ${override.model.name}` : "Unknown"}
                    </td>
                    <td className="p-3 text-ink-muted">{override.reason ?? "—"}</td>
                    <td className="p-3">
                      <button type="button" onClick={() => editOverride(override)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/10">Edit</button>
                    </td>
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
