import { redirect } from "next/navigation";

/**
 * Billing moved to its own top-level nav group (`/dashboard/billing`).
 * This route is kept so existing links and bookmarks keep working.
 */
export default function LegacyBillingRedirect() {
  redirect("/dashboard/billing");
}
