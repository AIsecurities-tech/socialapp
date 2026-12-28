import { describe, expect, it } from "vitest";
import { loginRedirectUrl, resolveLoginDestination, safeDashboardDestination } from "./login-destination";

const member = { workspaceId: "workspace" };
const week = "/dashboard/calendar?view=week";

describe("safeDashboardDestination", () => {
  it("keeps dashboard paths with their query", () => {
    for (const path of [
      "/dashboard",
      "/dashboard/content/create",
      "/dashboard/content/creative",
      week,
      "/dashboard/calendar?view=week&date=2027-01-15",
      week + "&tag=a%26b&tag=c",
      "/dashboard/calendar?view=week#today",
    ]) {
      expect(safeDashboardDestination(path)).toBe(path);
    }
  });

  it("rejects missing input and non-dashboard internal paths", () => {
    for (const next of [null, undefined, "", "/", "/login", "/onboarding", "/reset-password?forced=1", "/dashboard-other", "/dashboardx", "/dashboard/../login", "/api/dashboard"]) {
      expect(safeDashboardDestination(next)).toBeNull();
    }
  });

  it("rejects external, protocol-relative and scheme URLs", () => {
    for (const next of [
      "https://evil.invalid/dashboard",
      "http://evil.invalid",
      "//evil.invalid",
      "//evil.invalid/dashboard",
      "///evil.invalid",
      "javascript:alert(1)",
      "JavaScript:alert(1)//dashboard",
      "data:text/html,<script>alert(1)</script>",
    ]) {
      expect(safeDashboardDestination(next)).toBeNull();
    }
  });

  it("rejects backslashes and whitespace", () => {
    for (const next of ["/dashboard/\\evil.invalid", "\\\\evil.invalid", "/\\evil.invalid", " /dashboard", "/dashboard /x", "/dashboard\t/x", "/dashboard\n//evil.invalid"]) {
      expect(safeDashboardDestination(next)).toBeNull();
    }
  });

  it("rejects encoded slash, backslash, dot and percent tricks", () => {
    for (const next of [
      "/dashboard/%2fevil",
      "/dashboard/%2Fevil",
      "/dashboard/%5cevil",
      "/dashboard/%5Cevil",
      "/dashboard/%2e%2e/login",
      "/dashboard/x/%2E%2e",
      "/dashboard/%252e%252e/login",
      "/dashboard/%25",
      "%2fdashboard",
      "/%2f/evil.invalid",
    ]) {
      expect(safeDashboardDestination(next)).toBeNull();
    }
  });

  it("handles very long input without throwing", () => {
    const longPath = "/dashboard/" + "a".repeat(20_000);
    expect(safeDashboardDestination(longPath)).toBe(longPath);
    expect(safeDashboardDestination("//" + "evil.".repeat(5_000) + "invalid")).toBeNull();
    expect(safeDashboardDestination("/dashboard/" + "%2e".repeat(5_000))).toBeNull();
  });
});

describe("resolveLoginDestination precedence", () => {
  it("forced reset wins over onboarding and next", () => {
    for (const workspaceId of [null, undefined, member.workspaceId]) {
      expect(resolveLoginDestination({ mustResetPassword: true, workspaceId }, week)).toBe("/reset-password?forced=1");
    }
  });

  it("onboarding wins for accounts without a workspace", () => {
    for (const workspaceId of [null, undefined, ""]) {
      expect(resolveLoginDestination({ workspaceId }, week)).toBe("/onboarding");
      expect(resolveLoginDestination({ mustResetPassword: false, workspaceId }, null)).toBe("/onboarding");
    }
  });

  it("members resume a safe next, else open Overview", () => {
    expect(resolveLoginDestination(member, "/dashboard/calendar?view=week&date=2027-01-15")).toBe("/dashboard/calendar?view=week&date=2027-01-15");
    expect(resolveLoginDestination(member, "/dashboard/content/create")).toBe("/dashboard/content/create");
    for (const next of [null, "", "/login", "//evil.invalid", "https://evil.invalid/dashboard", "javascript:alert(1)", "/dashboard/%2fevil"]) {
      expect(resolveLoginDestination(member, next)).toBe("/dashboard");
    }
  });
});

describe("loginRedirectUrl (middleware)", () => {
  it("carries the protected path and query in next", () => {
    const url = loginRedirectUrl("http://localhost:4700/dashboard/calendar?view=week&date=2027-01-15");
    expect(url.origin).toBe("http://localhost:4700");
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("next")).toBe("/dashboard/calendar?view=week&date=2027-01-15");
    expect(safeDashboardDestination(url.searchParams.get("next"))).toBe("/dashboard/calendar?view=week&date=2027-01-15");
  });

  it("omits the query when there is none and accepts URL objects", () => {
    const url = loginRedirectUrl(new URL("http://localhost:4700/dashboard/content/creative"));
    expect(url.searchParams.get("next")).toBe("/dashboard/content/creative");
    expect([...url.searchParams.keys()]).toEqual(["next"]);
  });

  it("round-trips encoded query values", () => {
    const url = loginRedirectUrl("http://localhost:4700/dashboard/calendar?view=week&tag=a%26b");
    expect(url.searchParams.get("next")).toBe("/dashboard/calendar?view=week&tag=a%26b");
  });
});
