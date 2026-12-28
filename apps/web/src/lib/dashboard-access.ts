/**
 * Pure access decisions for the dashboard layout. No I/O, so they can be
 * unit-tested directly.
 */

/** Outside /dashboard so the dashboard layout redirect cannot loop. */
export const ACTIVATION_PENDING_PATH = "/activation-pending";

export interface DashboardWorkspaceCandidate {
  isSuspended: boolean;
  brandCount: number;
  subscriptionStatus: string | null | undefined;
}

/**
 * The workspace the dashboard works in when no brand is requested. Mirrors
 * requireWorkspaceContext: first unsuspended workspace with a brand, else the
 * first membership (memberships ordered by createdAt).
 */
export function selectDashboardWorkspace<T extends DashboardWorkspaceCandidate>(workspaces: T[]): T | undefined {
  return workspaces.find((w) => !w.isSuspended && w.brandCount > 0) ?? workspaces[0];
}

/**
 * Where the dashboard layout must send the user instead of rendering, or null.
 * Only a PENDING_ACTIVATION subscription on the selected workspace redirects
 * (the case requireWorkspaceContext rejects with SUBSCRIPTION_PENDING); every
 * other state is handled by the pages themselves.
 */
export function dashboardRedirectFor(workspace: DashboardWorkspaceCandidate | undefined): string | null {
  return workspace?.subscriptionStatus === "PENDING_ACTIVATION" ? ACTIVATION_PENDING_PATH : null;
}
