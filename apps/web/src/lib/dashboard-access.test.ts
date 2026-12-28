import { describe, expect, it } from "vitest";
import {
  ACTIVATION_PENDING_PATH,
  dashboardRedirectFor,
  selectDashboardWorkspace,
  type DashboardWorkspaceCandidate,
} from "./dashboard-access";

const ws = (
  id: string,
  over: Partial<DashboardWorkspaceCandidate> = {},
): DashboardWorkspaceCandidate & { id: string } => ({
  id,
  isSuspended: false,
  brandCount: 1,
  subscriptionStatus: "ACTIVE",
  ...over,
});

describe("dashboardRedirectFor", () => {
  it("sends PENDING_ACTIVATION to /activation-pending", () => {
    expect(ACTIVATION_PENDING_PATH).toBe("/activation-pending");
    expect(dashboardRedirectFor(ws("a", { subscriptionStatus: "PENDING_ACTIVATION" }))).toBe("/activation-pending");
  });

  it("redirect target is outside /dashboard (no loop)", () => {
    expect(ACTIVATION_PENDING_PATH.startsWith("/dashboard")).toBe(false);
  });

  it.each(["ACTIVE", "TRIALING", "PAST_DUE", "CANCELED", "EXPIRED", "pending_activation", ""])(
    "does not redirect for status %j",
    (status) => {
      expect(dashboardRedirectFor(ws("a", { subscriptionStatus: status }))).toBeNull();
    },
  );

  it("does not redirect without a subscription or workspace", () => {
    expect(dashboardRedirectFor(ws("a", { subscriptionStatus: null }))).toBeNull();
    expect(dashboardRedirectFor(ws("a", { subscriptionStatus: undefined }))).toBeNull();
    expect(dashboardRedirectFor(undefined)).toBeNull();
  });
});

describe("selectDashboardWorkspace", () => {
  it("returns undefined for no memberships", () => {
    expect(selectDashboardWorkspace([])).toBeUndefined();
  });

  it("picks the first unsuspended workspace with a brand", () => {
    const list = [
      ws("suspended", { isSuspended: true }),
      ws("empty", { brandCount: 0 }),
      ws("pick"),
      ws("later"),
    ];
    expect(selectDashboardWorkspace(list)?.id).toBe("pick");
  });

  it("falls back to the first membership when none qualifies", () => {
    const list = [ws("first", { isSuspended: true }), ws("second", { brandCount: 0 })];
    expect(selectDashboardWorkspace(list)?.id).toBe("first");
  });

  it("matches requireWorkspaceContext selection for every small membership combination", () => {
    // Exhaustive over lists of length 1..3 with each workspace suspended/not and with/without brands.
    const flags = [
      { isSuspended: false, brandCount: 1 },
      { isSuspended: false, brandCount: 0 },
      { isSuspended: true, brandCount: 1 },
      { isSuspended: true, brandCount: 0 },
    ];
    const lists: ReturnType<typeof ws>[][] = [];
    const build = (prefix: ReturnType<typeof ws>[]) => {
      if (prefix.length > 0) lists.push(prefix);
      if (prefix.length === 3) return;
      flags.forEach((f, i) => build([...prefix, ws(`${prefix.length}-${i}`, f)]));
    };
    build([]);
    expect(lists.length).toBe(4 + 16 + 64);

    for (const list of lists) {
      // Reference: the selection in api-auth.ts requireWorkspaceContext, on the same shape.
      const memberships = list.map((w) => ({ workspace: { ...w, brands: Array(w.brandCount).fill(0) } }));
      const expected =
        memberships.find(({ workspace }) => !workspace.isSuspended && workspace.brands.length > 0) ?? memberships[0];
      expect(selectDashboardWorkspace(list)?.id).toBe(expected.workspace.id);
    }
  });

  it("redirects only when the selected workspace is pending", () => {
    // A pending workspace without brands is skipped when another workspace qualifies.
    const list = [ws("pending", { brandCount: 0, subscriptionStatus: "PENDING_ACTIVATION" }), ws("active")];
    expect(dashboardRedirectFor(selectDashboardWorkspace(list))).toBeNull();
    // ...but is used (and redirects) when it is the fallback.
    const only = [ws("pending", { brandCount: 0, subscriptionStatus: "PENDING_ACTIVATION" })];
    expect(dashboardRedirectFor(selectDashboardWorkspace(only))).toBe("/activation-pending");
  });
});
