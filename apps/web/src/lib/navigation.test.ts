import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CALENDAR_PATH, CALENDAR_VIEWS, parseCalendarView } from "./calendar-view";
import { activeHref, destinations, findActiveGroupId, hasMultipleDestinations, NAV_GROUPS, pathOf } from "./navigation";

const APP_DIR = path.resolve(__dirname, "../app");

/** Query values each page actually renders. Extend this when a page gains a view. */
const HANDLED: Record<string, Record<string, string[]>> = {
  "/dashboard/brand": { tab: ["brain", "intelligence", "guidelines", "assets", "analyzer"] },
  "/dashboard/content": { status: ["DRAFT", "REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "FAILED"] },
  "/dashboard/calendar": { view: ["month", "week", "list"] },
  "/dashboard/automation": { tab: ["mine", "recipes", "runs"] },
  "/dashboard/social": { tab: ["connected", "status"] },
  "/dashboard/analytics": { tab: ["performance", "audience", "content"] },
  "/dashboard/billing": { tab: ["plan", "usage", "upgrade", "history"] },
  "/dashboard/settings": { tab: ["profile", "workspace", "notifications", "preferences", "security"] },
};

const links = NAV_GROUPS.flatMap((group) => [
  { where: group.label, label: group.label, href: group.href, disabled: false },
  ...group.items.map((item) => ({
    where: group.label,
    label: item.label,
    href: item.href,
    disabled: item.available === false,
  })),
]);

describe("NAV_GROUPS", () => {
  it.each(links.filter((l) => !l.disabled))("$where / $label ($href) resolves to a page", ({ href }) => {
    const route = pathOf(href);
    const file = path.join(APP_DIR, ...route.split("/").filter(Boolean), "page.tsx");
    expect(existsSync(file), `${file} is missing`).toBe(true);
  });

  it.each(links.filter((l) => !l.disabled && l.href.includes("?")))(
    "$where / $label ($href) uses a query value the page handles",
    ({ href }) => {
      const params = new URLSearchParams(href.split("?")[1]);
      const allowed = HANDLED[pathOf(href)];
      expect(allowed, `no allow-list entry for ${pathOf(href)}`).toBeDefined();
      for (const [key, value] of params) {
        expect(allowed[key], `${pathOf(href)} does not handle ?${key}=`).toBeDefined();
        expect(allowed[key]).toContain(value);
      }
    },
  );

  it("has no duplicate destinations inside a group", () => {
    for (const group of NAV_GROUPS) {
      const hrefs = group.items.filter((i) => i.available !== false).map((i) => i.href);
      expect(new Set(hrefs).size, group.label).toBe(hrefs.length);
    }
  });

  it("offers only Month, Week and List for the calendar", () => {
    const calendar = NAV_GROUPS.find((g) => g.id === "calendar");
    expect(calendar?.items.map((i) => i.label)).toEqual(["Month", "Week", "List"]);
  });

  it("marks the item for the page being shown as active", () => {
    expect(activeHref("/dashboard/billing", new URLSearchParams())).toBe("/dashboard/billing");
    expect(activeHref("/dashboard/billing", new URLSearchParams("tab=plan"))).toBe("/dashboard/billing");
    expect(activeHref("/dashboard/billing", new URLSearchParams("tab=usage"))).toBe("/dashboard/billing?tab=usage");
    expect(activeHref("/dashboard/calendar", new URLSearchParams())).toBe("/dashboard/calendar?view=month");
    expect(activeHref("/dashboard/content", new URLSearchParams("status=draft"))).toBe("/dashboard/content?status=DRAFT");
    for (const group of NAV_GROUPS) {
      for (const item of group.items.filter((i) => i.available !== false)) {
        const [route, query = ""] = item.href.split("?");
        expect(activeHref(route, new URLSearchParams(query))).toBe(item.href);
      }
    }
  });

  it("has unique group ids and unique item keys (Sidebar keys items by label::href)", () => {
    const ids = NAV_GROUPS.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const group of NAV_GROUPS) {
      const keys = group.items.map((i) => `${i.label}::${i.href}`);
      expect(new Set(keys).size, group.label).toBe(keys.length);
      const labels = group.items.map((i) => i.label);
      expect(new Set(labels).size, group.label).toBe(labels.length);
    }
  });

  it("has no duplicate item hrefs across groups", () => {
    const seen = new Map<string, string>();
    for (const group of NAV_GROUPS) {
      for (const item of group.items.filter((i) => i.available !== false)) {
        expect(seen.get(item.href), `${item.href} in ${group.label} and ${seen.get(item.href)}`).toBeUndefined();
        seen.set(item.href, group.label);
      }
    }
  });

  it("uses calendar ?view= values that parseCalendarView accepts as-is", () => {
    const calendar = NAV_GROUPS.find((g) => g.id === "calendar")!;
    for (const item of calendar.items) {
      expect(pathOf(item.href)).toBe(CALENDAR_PATH);
      const view = new URLSearchParams(item.href.split("?")[1]).get("view");
      expect(CALENDAR_VIEWS).toContain(view);
      expect(parseCalendarView(view)).toBe(view);
    }
  });

  it("never links unavailable items to an existing page and keeps them out of destinations", () => {
    for (const group of NAV_GROUPS) {
      for (const item of group.items.filter((i) => i.available === false)) {
        expect(item.note, item.label).toBeTruthy();
        expect(destinations(group)).not.toContain(item);
      }
    }
  });

  describe("active item for nested and exact routes", () => {
    const enabled = NAV_GROUPS.flatMap((g) => destinations(g).map((item) => ({ group: g.id, item })));
    const activeItems = (pathname: string, query = "") => {
      const current = activeHref(pathname, new URLSearchParams(query));
      return enabled.filter(({ item }) => item.href === current).map(({ group, item }) => `${group}/${item.label}`);
    };

    it("marks Social Post (not All Content) on /dashboard/content/create", () => {
      expect(activeItems("/dashboard/content/create")).toEqual(["create/Social Post"]);
    });

    it("marks Structured/Carousel (not Creation Hub) on /dashboard/create/structured", () => {
      expect(activeItems("/dashboard/create/structured")).toEqual(["create/Structured/Carousel"]);
    });

    it("matches /dashboard to Overview only, and Overview only on /dashboard exactly", () => {
      expect(activeItems("/dashboard")).toEqual(["home/Overview"]);
      for (const route of ["/dashboard/activity", "/dashboard/getting-started", "/dashboard/content", "/dashboard/billing"]) {
        expect(activeItems(route)).not.toContain("home/Overview");
      }
    });

    it("keeps Calendar items active for ?view= and extra params, defaulting unknown views to Month", () => {
      expect(activeItems("/dashboard/calendar", "view=week")).toEqual(["calendar/Week"]);
      expect(activeItems("/dashboard/calendar", "view=week&date=2026-03-10")).toEqual(["calendar/Week"]);
      expect(activeItems("/dashboard/calendar", "view=list")).toEqual(["calendar/List"]);
      expect(activeItems("/dashboard/calendar")).toEqual(["calendar/Month"]);
      expect(activeItems("/dashboard/calendar", "view=bogus")).toEqual(["calendar/Month"]);
    });

    it("marks exactly one item for every enabled item's own URL", () => {
      for (const { group, item } of enabled) {
        const [route, query = ""] = item.href.split("?");
        expect(activeItems(route, query)).toEqual([`${group}/${item.label}`]);
      }
    });
  });

  it("finds the owning group by longest path match, with /dashboard matching only itself", () => {
    expect(findActiveGroupId("/dashboard")).toBe("home");
    expect(findActiveGroupId("/dashboard/calendar")).toBe("calendar");
    expect(findActiveGroupId("/dashboard/content")).toBe("content");
    // /dashboard/content/create is a Create item, more specific than Content's /dashboard/content.
    expect(findActiveGroupId("/dashboard/content/create")).toBe("create");
    expect(findActiveGroupId("/dashboard/content/123")).toBe("content");
    expect(findActiveGroupId("/dashboard/ai-marketing/campaigns/abc")).toBe("ai-marketing");
    expect(findActiveGroupId("/dashboard/unknown")).toBeNull();
    expect(findActiveGroupId("/dashboard/calendarx")).toBeNull();
    for (const group of NAV_GROUPS) {
      for (const item of destinations(group)) expect(findActiveGroupId(pathOf(item.href)), item.label).toBe(group.id);
    }
  });

  it("shows a chevron only for groups with more than one destination", () => {
    expect(hasMultipleDestinations({ id: "x", label: "X", icon: "Home", href: "/a", items: [{ label: "A", href: "/a" }] })).toBe(false);
    expect(hasMultipleDestinations(NAV_GROUPS[0])).toBe(true);
  });
});
