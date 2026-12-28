/**
 * Super Admin navigation (Addendum Section E).
 *
 * Two levels: a domain group, then the surfaces inside it. Groups are collapsible
 * and every entry resolves to a real page — there are no placeholder branches.
 *
 * `superAdminOnly` marks a surface whose writes require SUPER_ADMIN. An ADMIN can
 * still open it read-only, so the item stays visible rather than disappearing and
 * making the panel look different for different operators.
 */

export interface AdminNavItem {
  label: string;
  href: string;
  /** One line describing the surface, shown as a tooltip. */
  hint: string;
  superAdminOnly?: boolean;
  items?: AdminNavItem[];
}

export interface AdminNavGroup {
  id: string;
  label: string;
  icon: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "operations",
    label: "Operations",
    icon: "◈",
    items: [
      { label: "Overview", href: "/dashboard", hint: "Platform totals and the current operational picture" },
      { label: "Users & workspaces", href: "/users", hint: "Accounts, memberships, suspension, and disablement" },
      { label: "Content oversight", href: "/content", hint: "Read-only view of content across every workspace" },
      { label: "Background jobs", href: "/jobs", hint: "Generation and publishing queue, failures, and retries" },
      { label: "Platform analytics", href: "/analytics", hint: "Cross-workspace aggregates the database can prove" },
      { label: "Audit log", href: "/audit", hint: "Every recorded privileged action with its actor" },
    ],
  },
  {
    id: "ai",
    label: "AI platform",
    icon: "✦",
    items: [
      { label: "AI providers", href: "/providers", hint: "Registered providers, capabilities, and activation" },
      { label: "AI routing", href: "/routing", hint: "Which provider serves each operation, per plan", superAdminOnly: true },
      { label: "Prompt management", href: "/prompts", hint: "Versioned generation prompts with rollback" , superAdminOnly: true },
      { label: "Content templates", href: "/templates", hint: "Industry starting points offered to clients", superAdminOnly: true },
      { label: "System health", href: "/health", hint: "Live probes of database, queue, worker, and providers" },
      { label: "API management", href: "/integrations", hint: "Credential presence and connectivity tests" },
      { label: "AI Observability", href: "/observability", hint: "Generation telemetry and metrics" },
    ],
  },
  {
    id: "commercial",
    label: "Commercial",
    icon: "▦",
    items: [
      { label: "Plans & billing", href: "/plans", hint: "Plan catalogue, limits, and entitlements" },
      { label: "Usage & cost", href: "/usage", hint: "Plan value against estimated provider spend" },
      { label: "Credits", href: "/credits", hint: "Balances and manual credit adjustments", superAdminOnly: true },
    ],
  },
  {
    id: "growth",
    label: "Growth",
    icon: "◍",
    items: [
      { label: "Contact requests", href: "/contact-requests", hint: "Contact and demo submissions from the public site" },
      { label: "Testimonials", href: "/testimonials", hint: "Quotes published on the landing page", superAdminOnly: true },
    ],
  },
  {
    id: "platform",
    label: "Platform",
    icon: "○",
    items: [
      { label: "Design & branding", href: "/design", hint: "Theme tokens, logo, and site identity", superAdminOnly: true },
      { label: "Feature flags", href: "/feature-flags", hint: "Runtime capability switches", superAdminOnly: true },
      { label: "System configuration", href: "/system", hint: "Operator settings that survive a redeploy", superAdminOnly: true },
      { label: "Security settings", href: "/security", hint: "What this deployment actually enforces" },
      { label: "Administrators", href: "/admins", hint: "Panel accounts and their roles", superAdminOnly: true },
    ],
  },
];

/** Resolves the group that owns a path, preferring the longest match. */
export function findAdminActiveGroupId(pathname: string): string | null {
  let bestId: string | null = null;
  let bestLength = -1;

  for (const group of ADMIN_NAV_GROUPS) {
    for (const item of group.items) {
      const matches = item.href === pathname || pathname.startsWith(`${item.href}/`);
      if (matches && item.href.length > bestLength) {
        bestId = group.id;
        bestLength = item.href.length;
      }
    }
  }

  return bestId;
}
