"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  Tabs,
  UnavailableState,
} from "@/components/dashboard/PageShell";

interface Run {
  id: string;
  status: string;
  startedAt: string;
  finishedAt: string | null;
  log: string | null;
  automationName: string;
}

interface Automation {
  id: string;
  name: string;
  cronExpr: string;
  recipe: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
  runs: Omit<Run, "automationName">[];
}

interface Payload {
  automations: Automation[];
  runs: Run[];
  automationEnabled: boolean;
  planName: string | null;
}

const TABS = [
  { id: "mine", label: "My Automations" },
  { id: "recipes", label: "Automation Recipes" },
  { id: "runs", label: "Runs & History" },
];

/** Starting points that map onto the generation recipe the worker understands. */
const RECIPES = [
  {
    id: "weekly-mix",
    name: "Weekly content mix",
    summary: "Five promotional and educational posts every Monday morning, delivered to review.",
    cronExpr: "0 8 * * 1",
    recipe: { contentType: "PROMOTIONAL", platform: "INSTAGRAM", count: 5, objective: "Weekly brand awareness mix" },
  },
  {
    id: "daily-caption",
    name: "Daily caption",
    summary: "One caption each weekday morning so there is always something ready to post.",
    cronExpr: "0 7 * * 1-5",
    recipe: { contentType: "EDUCATIONAL", platform: "INSTAGRAM", count: 1, objective: "Daily educational caption" },
  },
  {
    id: "linkedin-authority",
    name: "LinkedIn authority posts",
    summary: "Three professional posts each week aimed at industry credibility.",
    cronExpr: "0 9 * * 2,4,6",
    recipe: { contentType: "EDUCATIONAL", platform: "LINKEDIN", count: 3, objective: "Industry authority and insight" },
  },
  {
    id: "monthly-campaign",
    name: "Monthly campaign burst",
    summary: "Ten campaign posts on the first of the month for offers and seasonal pushes.",
    cronExpr: "0 8 1 * *",
    recipe: { contentType: "SEASONAL", platform: "FACEBOOK", count: 10, objective: "Monthly campaign and seasonal offers" },
  },
];

function runStatusClass(status: string) {
  if (status === "SUCCESS") return "bg-success/10 text-success";
  if (status === "FAILED") return "bg-error/10 text-error";
  if (status === "RUNNING") return "bg-primary-100 text-primary-900";
  return "bg-ink/5 text-ink-muted";
}

export default function AutomationPage() {
  const tab = useSearchParams().get("tab") ?? "mine";
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/automations", { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Automations could not be loaded.");
      setData(payload);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Automations could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createFromRecipe(recipe: (typeof RECIPES)[number]) {
    setBusy(recipe.id);
    setNotice(null);
    try {
      const response = await fetch("/api/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: recipe.name, cronExpr: recipe.cronExpr, recipe: recipe.recipe }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Automation could not be created.");
      setNotice({ message: `“${recipe.name}” is active. Generated drafts arrive in Content for review.`, type: "success" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof Error ? caught.message : "Automation could not be created.", type: "error" });
    } finally {
      setBusy(null);
    }
  }

  async function toggle(automation: Automation) {
    setBusy(automation.id);
    setNotice(null);
    try {
      const response = await fetch(`/api/automations/${automation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !automation.isActive }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === "string" ? payload.error : "Automation could not be updated.");
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof Error ? caught.message : "Automation could not be updated.", type: "error" });
    } finally {
      setBusy(null);
    }
  }

  async function remove(automation: Automation) {
    setBusy(automation.id);
    setNotice(null);
    try {
      const response = await fetch(`/api/automations/${automation.id}`, { method: "DELETE" });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(typeof payload.error === "string" ? payload.error : "Automation could not be deleted.");
      }
      setNotice({ message: `“${automation.name}” was removed.`, type: "success" });
      await load();
    } catch (caught) {
      setNotice({ message: caught instanceof Error ? caught.message : "Automation could not be deleted.", type: "error" });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Automation"
        title="Scheduled content"
        description="Automations generate drafts on a schedule. They never publish on their own — output always lands in review first."
      />
      <Tabs tabs={TABS} current={tab} basePath="/dashboard/automation" />

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`mb-6 rounded-lg border p-4 text-sm ${
            notice.type === "success" ? "border-success/25 bg-success/10 text-success" : "border-error/25 bg-error/10 text-error"
          }`}
        >
          {notice.message}
        </div>
      )}

      {loading ? (
        <LoadingBlock label="Loading automations" />
      ) : error ? (
        <ErrorBlock message={error} onRetry={() => void load()} />
      ) : data ? (
        <>
          {!data.automationEnabled && (
            <div className="mb-6">
              <UnavailableState
                title="Automation is not included in your plan"
                reason={`The ${data.planName ?? "current"} plan does not include scheduled generation, so new automations cannot be created. Existing automations are shown read-only.`}
                unlocks="A plan with automation enabled — see Billing to compare plans."
              />
            </div>
          )}

          {tab === "mine" &&
            (data.automations.length === 0 ? (
              <EmptyState
                title="No automations yet"
                description="Automation recipes are ready-made schedules you can start from. Pick one and adjust it later."
                action={
                  <Link
                    href="/dashboard/automation?tab=recipes"
                    className="rounded-lg bg-primary-700 px-5 py-3 text-sm font-semibold text-white hover:brightness-95"
                  >
                    Browse recipes
                  </Link>
                }
              />
            ) : (
              <ul className="space-y-4">
                {data.automations.map((automation) => {
                  const lastRun = automation.runs[0];
                  return (
                    <li key={automation.id} className="card-surface p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="font-display text-lg font-semibold text-ink">{automation.name}</h3>
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                automation.isActive ? "bg-success/10 text-success" : "bg-ink/5 text-ink-muted"
                              }`}
                            >
                              {automation.isActive ? "Active" : "Paused"}
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-ink-muted">
                            Schedule <code className="rounded bg-ink/5 px-1.5 py-0.5 text-xs">{automation.cronExpr}</code> ·{" "}
                            {String(automation.recipe.count ?? "?")} × {String(automation.recipe.contentType ?? "post")} for{" "}
                            {String(automation.recipe.platform ?? "all platforms")}
                          </p>
                          <p className="mt-1 text-xs text-ink-muted">
                            {lastRun
                              ? `Last run ${new Date(lastRun.startedAt).toLocaleString()} — ${lastRun.status}`
                              : "Has not run yet."}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => void toggle(automation)}
                            disabled={busy === automation.id || !data.automationEnabled}
                            className="rounded-lg border border-ink/15 bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-ink/5 disabled:opacity-55"
                          >
                            {automation.isActive ? "Pause" : "Resume"}
                          </button>
                          <button
                            type="button"
                            onClick={() => void remove(automation)}
                            disabled={busy === automation.id}
                            className="rounded-lg border border-error/25 bg-surface px-4 py-2.5 text-sm font-medium text-error hover:bg-error/5 disabled:opacity-55"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ))}

          {tab === "recipes" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {RECIPES.map((recipe) => (
                <article key={recipe.id} className="card-surface flex flex-col p-5">
                  <h3 className="font-display text-lg font-semibold text-ink">{recipe.name}</h3>
                  <p className="mt-2 flex-1 text-sm leading-6 text-ink-muted">{recipe.summary}</p>
                  <p className="mt-3 text-xs text-ink-muted">
                    Cron <code className="rounded bg-ink/5 px-1.5 py-0.5">{recipe.cronExpr}</code> ·{" "}
                    {recipe.recipe.count} per run
                  </p>
                  <button
                    type="button"
                    onClick={() => void createFromRecipe(recipe)}
                    disabled={busy === recipe.id || !data.automationEnabled}
                    className="mt-5 rounded-lg bg-primary-700 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {busy === recipe.id ? "Creating…" : data.automationEnabled ? "Use this recipe" : "Requires plan upgrade"}
                  </button>
                </article>
              ))}
            </div>
          )}

          {tab === "runs" &&
            (data.runs.length === 0 ? (
              <EmptyState
                title="No runs recorded"
                description="Once an automation fires, each attempt is logged here with its status and any error message."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-ink/15">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <caption className="sr-only">Automation run history</caption>
                  <thead className="border-b border-ink/15 bg-surface text-xs font-semibold text-ink-muted">
                    <tr>
                      <th scope="col" className="px-5 py-3">Automation</th>
                      <th scope="col" className="px-5 py-3">Status</th>
                      <th scope="col" className="px-5 py-3">Started</th>
                      <th scope="col" className="px-5 py-3">Finished</th>
                      <th scope="col" className="px-5 py-3">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10 bg-surface-raised">
                    {data.runs.map((run) => (
                      <tr key={run.id}>
                        <th scope="row" className="px-5 py-3 font-medium text-ink">{run.automationName}</th>
                        <td className="px-5 py-3">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${runStatusClass(run.status)}`}>
                            {run.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-ink-muted">{new Date(run.startedAt).toLocaleString()}</td>
                        <td className="px-5 py-3 text-ink-muted">
                          {run.finishedAt ? new Date(run.finishedAt).toLocaleString() : "—"}
                        </td>
                        <td className="px-5 py-3 text-ink-muted">{run.log ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
        </>
      ) : null}
    </div>
  );
}
