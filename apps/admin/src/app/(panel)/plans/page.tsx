"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, AdminApiError } from "@/lib/client-api";
import { DataTable, Metric, PanelError, PanelHeader, PanelLoading, PanelNotice, StatusPill } from "@/components/Panel";

interface Plan { id: string; name: string; priceMonthlyCents: number; priceMonthlyUsdCents: number | null; credits: number; textGenLimit: number; imageGenLimit: number; videoGenLimit: number; voiceGenLimit: number; maxPlatforms: number; maxBrands: number; maxUsers: number; storageMb: number; automationEnabled: boolean; advancedAiEnabled: boolean; isActive: boolean; }
interface QualityTier { id: string; name: string; }
interface Entitlement { id: string; key: string; description: string | null; planLimits: { planId: string; limit: number; plan: Plan }[]; }
interface CostProtectionRule { id: string; name: string; targetType: string; targetId: string | null; period: string; metric: string; threshold: number; action: string; fallbackTierId: string | null; isActive: boolean; createdAt: string; }

type PlanForm = Omit<Plan, "id" | "isActive">;
const EMPTY_PLAN: PlanForm = { name: "", priceMonthlyCents: 0, priceMonthlyUsdCents: null, credits: 100, textGenLimit: 50, imageGenLimit: 10, videoGenLimit: 0, voiceGenLimit: 0, maxPlatforms: 1, maxBrands: 1, maxUsers: 1, storageMb: 1024, automationEnabled: false, advancedAiEnabled: false };

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [rules, setRules] = useState<CostProtectionRule[]>([]);
  const [qualityTiers, setQualityTiers] = useState<QualityTier[]>([]);
  const [activeTab, setActiveTab] = useState<"plans" | "entitlements" | "cost_protection">("plans");

  const [planForm, setPlanForm] = useState<PlanForm>(EMPTY_PLAN);
  const [entitlementForm, setEntitlementForm] = useState({ key: "", description: "" });
  const [ruleForm, setRuleForm] = useState({ name: "", targetType: "GLOBAL", targetId: "", period: "MONTHLY", metric: "COST", threshold: 10, action: "WARN", fallbackTierId: "", isActive: true });
  
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actioning, setActioning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; tone: "success" | "error" } | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [planData, entData, ruleData, routingData, sessionData] = await Promise.all([
        adminApi<{ plans: Plan[] }>("/api/plans"),
        adminApi<{ entitlements: Entitlement[] }>("/api/entitlements"),
        adminApi<{ rules: CostProtectionRule[] }>("/api/cost-protection"),
        adminApi<{ qualityTiers: QualityTier[] }>("/api/routing-v2"),
        adminApi<{ admin: { role: string } }>("/api/auth/me")
      ]);
      setPlans(planData.plans);
      setEntitlements(entData.entitlements);
      setRules(ruleData.rules);
      setQualityTiers(routingData.qualityTiers);
      setCanManage(sessionData.admin.role === "SUPER_ADMIN");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Data could not be loaded."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function createPlan(event: React.FormEvent) {
    event.preventDefault(); if (!canManage) return;
    setActioning("plan"); setError(null); setNotice(null);
    try {
      const result = await adminApi<{ plan: Plan }>("/api/plans", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(planForm) });
      setNotice({ message: `${result.plan.name} was created.`, tone: "success" }); setPlanForm(EMPTY_PLAN); await load();
    } catch (caught) { setNotice({ message: caught instanceof Error ? caught.message : "Plan could not be created.", tone: "error" }); }
    finally { setActioning(null); }
  }

  async function createEntitlement(event: React.FormEvent) {
    event.preventDefault(); if (!canManage) return;
    setActioning("entitlement"); setError(null); setNotice(null);
    try {
      await adminApi("/api/entitlements", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        key: entitlementForm.key, description: entitlementForm.description, planLimits: []
      }) });
      setNotice({ message: "Entitlement created.", tone: "success" }); setEntitlementForm({ key: "", description: "" }); await load();
    } catch (caught) { setNotice({ message: caught instanceof AdminApiError ? caught.detail : "Entitlement could not be created.", tone: "error" }); }
    finally { setActioning(null); }
  }

  async function createRule(event: React.FormEvent) {
    event.preventDefault(); if (!canManage) return;
    setActioning("rule"); setError(null); setNotice(null);
    try {
      await adminApi("/api/cost-protection", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        ...ruleForm, fallbackTierId: ruleForm.fallbackTierId || null, targetId: ruleForm.targetId || null
      }) });
      setNotice({ message: "Cost protection rule created.", tone: "success" }); 
      setRuleForm({ ...ruleForm, name: "", targetId: "" }); await load();
    } catch (caught: any) { setNotice({ message: caught instanceof AdminApiError ? caught.detail : "Rule could not be created.", tone: "error" }); }
    finally { setActioning(null); }
  }

  const selectClass = "mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm";
  const inputClass = "mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-mono";

  return <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
    <PanelHeader eyebrow="Commercial" title="Plans, Entitlements & Cost Protection" description="Manage plans, specific feature entitlements, and cost protection bounds." />
    
    {!canManage && !loading && <p className="mt-3 text-xs text-warning">Read-only access. Creating items requires SUPER_ADMIN.</p>}
    
    <div className="mt-6 flex gap-4 border-b border-white/10 pb-4">
      <button onClick={() => { setActiveTab("plans"); setNotice(null); }} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "plans" ? "bg-accent text-white" : "bg-white/5 hover:bg-white/10 text-white/70"}`}>Plans</button>
      <button onClick={() => { setActiveTab("entitlements"); setNotice(null); }} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "entitlements" ? "bg-accent text-white" : "bg-white/5 hover:bg-white/10 text-white/70"}`}>Entitlements</button>
      <button onClick={() => { setActiveTab("cost_protection"); setNotice(null); }} className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${activeTab === "cost_protection" ? "bg-accent text-white" : "bg-white/5 hover:bg-white/10 text-white/70"}`}>Cost Protection</button>
    </div>

    {error && <div className="mt-6"><PanelError message={error} onRetry={() => void load()} /></div>}
    {notice && <div className="mt-6"><PanelNotice message={notice.message} tone={notice.tone} /></div>}
    
    {loading ? <div className="mt-8"><PanelLoading label="Loading..." /></div> : activeTab === "plans" ? (
      <>
        <div className="mt-8 overflow-x-auto rounded-xl border border-white/10"><table className="min-w-[900px] w-full text-left text-sm"><caption className="sr-only">Configured subscription plans</caption><thead className="bg-white/5 text-xs text-ink-muted"><tr><th scope="col" className="p-3">Plan</th><th scope="col" className="p-3">Price/mo (INR)</th><th scope="col" className="p-3">Price/mo (USD)</th><th scope="col" className="p-3">Credits</th><th scope="col" className="p-3">Text</th><th scope="col" className="p-3">Image</th><th scope="col" className="p-3">Brands</th><th scope="col" className="p-3">Automation</th></tr></thead><tbody>{plans.map((plan) => <tr key={plan.id} className="border-t border-white/10"><td className="p-3 font-semibold">{plan.name}</td><td className="p-3">₹{(plan.priceMonthlyCents / 100).toFixed(0)}</td><td className="p-3"><UsdPriceCell plan={plan} canManage={canManage} onSaved={load} /></td><td className="p-3">{plan.credits}</td><td className="p-3">{plan.textGenLimit}</td><td className="p-3">{plan.imageGenLimit}</td><td className="p-3">{plan.maxBrands}</td><td className="p-3">{plan.automationEnabled ? "Yes" : "No"}</td></tr>)}</tbody></table>{plans.length === 0 && <p className="p-6 text-sm text-ink-muted">No plans configured.</p>}</div>
        
        <form onSubmit={createPlan} className="mt-8 rounded-xl border border-white/10 bg-white/5 p-5 sm:p-6"><div><h2 className="font-display text-lg font-semibold">Create legacy plan limits</h2><p className="mt-1 text-xs text-ink-muted">Maintained for V1 compatibility. For V2, configure Entitlements directly.</p></div><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Field label="Plan name"><input value={planForm.name} onChange={(event) => setPlanForm({ ...planForm, name: event.target.value.toUpperCase() })} required pattern="[A-Z][A-Z0-9_-]+" maxLength={40} className="field mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm" /></Field><NumberField label="Price INR (paise/month)" value={planForm.priceMonthlyCents} setValue={(value) => setPlanForm({ ...planForm, priceMonthlyCents: value })} /><NumberField label="Price USD (cents/month)" value={planForm.priceMonthlyUsdCents ?? 0} setValue={(value) => setPlanForm({ ...planForm, priceMonthlyUsdCents: value })} /><NumberField label="Credits" value={planForm.credits} setValue={(value) => setPlanForm({ ...planForm, credits: value })} /><NumberField label="Text generation limit" value={planForm.textGenLimit} setValue={(value) => setPlanForm({ ...planForm, textGenLimit: value })} /><NumberField label="Image generation limit" value={planForm.imageGenLimit} setValue={(value) => setPlanForm({ ...planForm, imageGenLimit: value })} /><NumberField label="Maximum brands" value={planForm.maxBrands} min={1} setValue={(value) => setPlanForm({ ...planForm, maxBrands: value })} /></div><button type="submit" disabled={!canManage || actioning === "plan"} className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">{actioning === "plan" ? "Creating…" : "Create plan"}</button></form>
      </>
    ) : activeTab === "entitlements" ? (
      <>
        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold">Define an Entitlement</h2>
          <form onSubmit={createEntitlement} className="card-surface mt-4 grid gap-4 p-5 lg:grid-cols-2">
            <label className="block"><span className="text-sm font-medium">Entitlement Key</span><input required value={entitlementForm.key} onChange={(e) => setEntitlementForm({...entitlementForm, key: e.target.value})} className={inputClass} placeholder="social.post.count" /></label>
            <label className="block"><span className="text-sm font-medium">Description</span><input value={entitlementForm.description} onChange={(e) => setEntitlementForm({...entitlementForm, description: e.target.value})} className={inputClass} placeholder="Max posts generated" /></label>
            <div className="lg:col-span-2 flex justify-end">
              <button type="submit" disabled={!canManage || actioning === "entitlement" || !entitlementForm.key} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45">
                {actioning === "entitlement" ? "Saving…" : "Save entitlement"}
              </button>
            </div>
          </form>
        </section>
        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold">Existing Entitlements</h2>
          {entitlements.length === 0 ? <p className="mt-4 text-sm text-ink-muted">No entitlements configured.</p> : (
            <DataTable columns={["Key", "Description", "Limits per Plan"]} caption="Entitlements" minWidth={600}>
              {entitlements.map((e) => (
                <tr key={e.id} className="border-t border-white/10">
                  <th scope="row" className="p-3 font-medium font-mono text-xs">{e.key}</th>
                  <td className="p-3 text-ink-muted text-xs">{e.description ?? "—"}</td>
                  <td className="p-3 text-xs text-ink-muted">{e.planLimits.length === 0 ? "No limits defined" : e.planLimits.map(pl => `${pl.plan.name}: ${pl.limit}`).join(", ")}</td>
                </tr>
              ))}
            </DataTable>
          )}
        </section>
      </>
    ) : activeTab === "cost_protection" ? (
      <>
        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold">Define a Cost Protection Rule</h2>
          <form onSubmit={createRule} className="card-surface mt-4 grid gap-4 p-5 lg:grid-cols-3">
            <label className="block"><span className="text-sm font-medium">Rule Name</span><input required value={ruleForm.name} onChange={(e) => setRuleForm({...ruleForm, name: e.target.value})} className={inputClass} placeholder="Global High Spender Block" /></label>
            <label className="block"><span className="text-sm font-medium">Target Type</span>
              <select required value={ruleForm.targetType} onChange={(e) => setRuleForm({...ruleForm, targetType: e.target.value})} className={selectClass}>
                <option value="GLOBAL">Global</option><option value="PLAN">Plan</option><option value="WORKSPACE">Workspace</option>
              </select>
            </label>
            <label className="block"><span className="text-sm font-medium">Target ID</span><input disabled={ruleForm.targetType === "GLOBAL"} required={ruleForm.targetType !== "GLOBAL"} value={ruleForm.targetId} onChange={(e) => setRuleForm({...ruleForm, targetId: e.target.value})} className={inputClass} placeholder="ID of Plan or Workspace" /></label>
            
            <label className="block"><span className="text-sm font-medium">Period</span>
              <select required value={ruleForm.period} onChange={(e) => setRuleForm({...ruleForm, period: e.target.value})} className={selectClass}>
                <option value="MONTHLY">Monthly</option><option value="DAILY">Daily</option>
              </select>
            </label>
            <label className="block"><span className="text-sm font-medium">Metric</span>
              <select required value={ruleForm.metric} onChange={(e) => setRuleForm({...ruleForm, metric: e.target.value})} className={selectClass}>
                <option value="COST">Provider Cost</option><option value="MARGIN">Margin (Credit ratio)</option><option value="GENERATIONS">Generations Count</option>
              </select>
            </label>
            <label className="block"><span className="text-sm font-medium">Threshold</span><input type="number" step="0.01" min="0" required value={ruleForm.threshold} onChange={(e) => setRuleForm({...ruleForm, threshold: parseFloat(e.target.value) || 0})} className={inputClass} /></label>

            <label className="block"><span className="text-sm font-medium">Action</span>
              <select required value={ruleForm.action} onChange={(e) => setRuleForm({...ruleForm, action: e.target.value})} className={selectClass}>
                <option value="WARN">Warn</option><option value="BLOCK">Block</option><option value="DOWNGRADE_TIER">Downgrade Tier</option><option value="ALLOW">Allow (Log only)</option>
              </select>
            </label>
            <label className="block"><span className="text-sm font-medium">Fallback Tier (If Downgrade)</span>
              <select disabled={ruleForm.action !== "DOWNGRADE_TIER"} required={ruleForm.action === "DOWNGRADE_TIER"} value={ruleForm.fallbackTierId} onChange={(e) => setRuleForm({...ruleForm, fallbackTierId: e.target.value})} className={selectClass}>
                <option value="">None</option>
                {qualityTiers.map(tier => <option key={tier.id} value={tier.id}>{tier.name}</option>)}
              </select>
            </label>
            
            <div className="lg:col-span-3 flex justify-end">
              <button type="submit" disabled={!canManage || actioning === "rule" || !ruleForm.name} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:opacity-45">
                {actioning === "rule" ? "Saving…" : "Save rule"}
              </button>
            </div>
          </form>
        </section>
        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold">Active Cost Protection Rules</h2>
          {rules.length === 0 ? <p className="mt-4 text-sm text-ink-muted">No rules configured.</p> : (
            <DataTable columns={["Name", "Target", "Condition", "Action", "Status"]} caption="Cost Protection Rules" minWidth={800}>
              {rules.map((r) => (
                <tr key={r.id} className="border-t border-white/10">
                  <th scope="row" className="p-3 font-medium font-mono text-xs">{r.name}</th>
                  <td className="p-3 text-ink-muted text-xs">{r.targetType} {r.targetId ? `(${r.targetId})` : ""}</td>
                  <td className="p-3 text-xs">{r.period} {r.metric} &gt; {r.threshold}</td>
                  <td className="p-3 text-xs text-ink-muted font-bold">{r.action} {r.fallbackTierId ? `(to Tier ${qualityTiers.find(q=>q.id===r.fallbackTierId)?.name})` : ""}</td>
                  <td className="p-3"><StatusPill value={r.isActive ? "active" : "inactive"} tone={r.isActive ? "ok" : "muted"} /></td>
                </tr>
              ))}
            </DataTable>
          )}
        </section>
      </>
    ) : null}
  </main>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block text-sm"><span className="mb-1.5 block text-ink-muted">{label}</span>{children}</label>; }
function NumberField({ label, value, setValue, min = 0 }: { label: string; value: number; setValue: (value: number) => void; min?: number }) { return <Field label={label}><input type="number" min={min} step={1} value={value} onChange={(event) => setValue(Number(event.target.value))} className="field mt-2 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm font-mono" /></Field>; }

function UsdPriceCell({ plan, canManage, onSaved }: { plan: Plan; canManage: boolean; onSaved: () => Promise<void> }) {
  const current = plan.priceMonthlyUsdCents == null ? "" : String(plan.priceMonthlyUsdCents / 100);
  const [value, setValue] = useState(current);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setValue(current); }, [current]);
  if (!canManage) return <>{plan.priceMonthlyUsdCents == null ? "—" : "$" + current}</>;
  async function save() {
    const dollars = value.trim() === "" ? null : Number(value);
    if (dollars !== null && (!Number.isFinite(dollars) || dollars < 0)) { setFailed(true); return; }
    setSaving(true); setFailed(false);
    try {
      await adminApi("/api/plans", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: plan.id, priceMonthlyUsdCents: dollars === null ? null : Math.round(dollars * 100) }) });
      await onSaved();
    } catch { setFailed(true); } finally { setSaving(false); }
  }
  return (
    <span className="inline-flex items-center gap-2">
      <input aria-label={"USD price for " + plan.name} type="number" min="0" step="0.01" value={value} onChange={(event) => setValue(event.target.value)} className="w-24 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-sm" />
      <button type="button" onClick={() => void save()} disabled={saving || value === current} className="rounded-md border border-white/15 px-2 py-1 text-xs disabled:opacity-40">{saving ? "Saving…" : "Save"}</button>
      {failed && <span role="alert" className="text-xs text-error">Not saved</span>}
    </span>
  );
}
