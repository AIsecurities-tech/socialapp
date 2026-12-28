/**
 * The single client navigation system (Addendum Section G).
 *
 * Ten top-level groups. Sub-items live inside their group â€” there is no
 * top-level menu per content subtype. Every item resolves to a real screen.
 *
 * `available: false` marks a capability that is not enabled in this deployment.
 * It renders as visibly unavailable rather than linking to a dead route.
 */
import { CALENDAR_PATH, parseCalendarView } from "./calendar-view";

export interface NavItem {
  label: string;
  href: string;
  available?: boolean;
  note?: string;
  items?: NavItem[];
}

export interface NavGroup {
  id: string;
  label: string;
  /** Name of a lucide-react icon, resolved by Sidebar.tsx. */
  icon: string;
  href: string;
  items: NavItem[];
}

/** Calendar `?view=` parsing lives in lib/calendar-view; re-exported for existing callers. */
export { parseCalendarView as calendarView };

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "home",
    label: "Home",
    icon: "Home",
    href: "/dashboard",
    items: [
      { label: "Overview", href: "/dashboard" },
      { label: "Getting Started", href: "/dashboard/getting-started" },
      { label: "Recent Activity", href: "/dashboard/activity" },
    ],
  },
  {
    id: "ai-marketing",
    label: "AI Marketing",
    icon: "Sparkles",
    href: "/dashboard/ai-marketing/business-profile",
    items: [
      { label: "Business Profile", href: "/dashboard/ai-marketing/business-profile" },
      { label: "Create a Post", href: "/dashboard/ai-marketing/create-post" },
      { label: "Festival Marketing", href: "/dashboard/ai-marketing/festival" },
      { label: "Apply Now / Hiring", href: "/dashboard/ai-marketing/hiring" },
      { label: "Offers & Promos", href: "/dashboard/ai-marketing/offers" },
      { label: "Product Showcase", href: "/dashboard/ai-marketing/product" },
      { label: "Reviews & Testimonials", href: "/dashboard/ai-marketing/reviews" },
      { label: "Content Ideas", href: "/dashboard/ai-marketing/ideas" },
      { label: "My Campaigns", href: "/dashboard/ai-marketing/campaigns" },
      { label: "AI History & Usage", href: "/dashboard/ai-marketing/history" },
    ],
  },
  {
    id: "brand",
    label: "Brand & Business",
    icon: "Palette",
    href: "/dashboard/brand",
    items: [
      { label: "Brand Brain", href: "/dashboard/brand" },
      { label: "Business Intelligence", href: "/dashboard/brand?tab=intelligence" },
      { label: "Brand Guidelines", href: "/dashboard/brand?tab=guidelines" },
      { label: "Brand Assets", href: "/dashboard/brand?tab=assets" },
      { label: "Website/Instagram Analyzer", href: "/dashboard/brand?tab=analyzer" },
    ],
  },
  {
    id: "create",
    label: "Create",
    icon: "PenSquare",
    href: "/dashboard/create",
    items: [
      { label: "Creation Hub", href: "/dashboard/create" },
      { label: "Social Post", href: "/dashboard/content/create" },
      { label: "Creative/Image", href: "/dashboard/content/creative" },
      { label: "Structured/Carousel", href: "/dashboard/create/structured" },
      // Video generation has no route and no configured provider, so it stays
      // explicitly unavailable rather than linking somewhere that 404s. The href
      // is the route it would occupy; it is never followed while available:false.
      { label: "Video/Reel", href: "/dashboard/create/video", available: false, note: "Not enabled in this deployment" },
    ],
  },
  {
    id: "content",
    label: "Content",
    icon: "LayoutGrid",
    href: "/dashboard/content",
    items: [
      { label: "All Content", href: "/dashboard/content" },
      { label: "Drafts", href: "/dashboard/content?status=DRAFT" },
      { label: "Review", href: "/dashboard/content?status=REVIEW" },
      { label: "Approved", href: "/dashboard/content?status=APPROVED" },
      { label: "Scheduled", href: "/dashboard/content?status=SCHEDULED" },
      { label: "Published", href: "/dashboard/content?status=PUBLISHED" },
      { label: "Failed", href: "/dashboard/content?status=FAILED" },
    ],
  },
  {
    id: "calendar",
    label: "Calendar",
    icon: "CalendarDays",
    href: "/dashboard/calendar",
    items: [
      { label: "Month", href: "/dashboard/calendar?view=month" },
      { label: "Week", href: "/dashboard/calendar?view=week" },
      { label: "List", href: "/dashboard/calendar?view=list" },
    ],
  },
  {
    id: "automation",
    label: "Automation",
    icon: "Workflow",
    href: "/dashboard/automation",
    items: [
      { label: "My Automations", href: "/dashboard/automation" },
      { label: "Automation Recipes", href: "/dashboard/automation?tab=recipes" },
      { label: "Runs & History", href: "/dashboard/automation?tab=runs" },
    ],
  },
  {
    id: "social",
    label: "Social Accounts",
    icon: "Share2",
    href: "/dashboard/social",
    items: [
      { label: "Connected Accounts", href: "/dashboard/social" },
      { label: "Connection Status", href: "/dashboard/social?tab=status" },
    ],
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: "BarChart3",
    href: "/dashboard/analytics",
    items: [
      { label: "Performance", href: "/dashboard/analytics" },
      { label: "Audience", href: "/dashboard/analytics?tab=audience" },
      { label: "Content Results", href: "/dashboard/analytics?tab=content" },
    ],
  },
  {
    id: "billing",
    label: "Billing",
    icon: "CreditCard",
    href: "/dashboard/billing",
    items: [
      { label: "Current Plan", href: "/dashboard/billing" },
      { label: "Usage & Credits", href: "/dashboard/billing?tab=usage" },
      { label: "Upgrade", href: "/dashboard/billing?tab=upgrade" },
      { label: "Billing History", href: "/dashboard/billing?tab=history" },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: "Settings",
    href: "/dashboard/settings",
    items: [
      { label: "Profile", href: "/dashboard/settings" },
      { label: "Workspace", href: "/dashboard/settings?tab=workspace" },
      { label: "Notifications", href: "/dashboard/settings?tab=notifications" },
      { label: "Preferences", href: "/dashboard/settings?tab=preferences" },
      { label: "Security", href: "/dashboard/settings?tab=security" },
    ],
  },
];

/** Strips the query string so active-state matching compares paths only. */
export function pathOf(href: string): string {
  return href.split("?")[0];
}

/**
 * The query parameter that selects a view on each route, and the value the page
 * shows when it is absent. Lets the sidebar mark the default item active.
 */
export const ROUTE_DEFAULT_QUERY: Record<string, { param: string; value: string } | undefined> = {
  "/dashboard/brand": { param: "tab", value: "brain" },
  "/dashboard/automation": { param: "tab", value: "mine" },
  "/dashboard/social": { param: "tab", value: "connected" },
  "/dashboard/analytics": { param: "tab", value: "performance" },
  "/dashboard/billing": { param: "tab", value: "plan" },
  "/dashboard/settings": { param: "tab", value: "profile" },
};

/**
 * The nav href that represents the page currently shown. Default views map to
 * the group's first item, whose href has no query.
 */
export function activeHref(pathname: string, params: URLSearchParams): string {
  if (pathname === CALENDAR_PATH) return `${pathname}?view=${parseCalendarView(params.get("view"))}`;
  const def = ROUTE_DEFAULT_QUERY[pathname];
  if (def) {
    const value = params.get(def.param);
    if (!value || value === def.value) return pathname;
    return `${pathname}?${def.param}=${value}`;
  }
  const status = params.get("status");
  if (pathname === "/dashboard/content" && status) return `${pathname}?status=${status.toUpperCase()}`;
  return pathname;
}

/** Items that link somewhere. Disabled items do not count as destinations. */
export function destinations(group: NavGroup): NavItem[] {
  return group.items.filter((item) => item.available !== false);
}

/** A group gets an expand chevron only when it has more than one distinct destination. */
export function hasMultipleDestinations(group: NavGroup): boolean {
  return new Set(destinations(group).map((item) => item.href)).size > 1;
}

/**
 * The group that owns `pathname`: the one with the longest matching href path,
 * exact or as a parent segment. `/dashboard` matches only itself, so it does not
 * claim every dashboard route.
 */
export function findActiveGroupId(pathname: string, groups: NavGroup[] = NAV_GROUPS): string | null {
  let bestId: string | null = null;
  let bestLength = -1;
  for (const group of groups) {
    const candidates = [pathOf(group.href), ...group.items.map((item) => pathOf(item.href))];
    for (const candidate of candidates) {
      const matches = candidate === pathname || (candidate !== "/dashboard" && pathname.startsWith(`${candidate}/`));
      if (matches && candidate.length > bestLength) {
        bestId = group.id;
        bestLength = candidate.length;
      }
    }
  }
  return bestId;
}

