import { prisma } from "@socialapp/db";

/**
 * Runtime feature-flag evaluation for the client app.
 *
 * Flags are authored in the admin panel. Two rules keep this safe:
 *
 * 1. A flag row that does not exist resolves to the caller's `fallback`, so the
 *    app keeps working on a database that predates the flag.
 * 2. A database error never silently enables a capability — it resolves to the
 *    `fallback` the caller declared, which for gated writes should be `false`.
 */
export async function isFeatureEnabled(
  key: string,
  options: { workspaceId?: string; fallback?: boolean } = {}
): Promise<boolean> {
  const fallback = options.fallback ?? false;
  try {
    const flag = await prisma.featureFlag.findUnique({
      where: { key },
      select: { isEnabled: true, workspaceIds: true },
    });
    if (!flag) return fallback;
    if (!flag.isEnabled) return false;
    // An empty allowlist means the flag applies to everyone.
    if (flag.workspaceIds.length === 0) return true;
    return options.workspaceId ? flag.workspaceIds.includes(options.workspaceId) : false;
  } catch {
    return fallback;
  }
}

/** Thrown by gated handlers so the caller receives an explicit reason. */
export class FeatureDisabledError extends Error {
  constructor(public readonly key: string, message: string) {
    super(message);
    this.name = "FeatureDisabledError";
  }
}

export async function assertFeatureEnabled(key: string, workspaceId: string, message: string): Promise<void> {
  const enabled = await isFeatureEnabled(key, { workspaceId, fallback: false });
  if (!enabled) throw new FeatureDisabledError(key, message);
}
