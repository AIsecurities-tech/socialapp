import { NextResponse } from "next/server";
import { Prisma, prisma } from "@socialapp/db";
import { getAdminSession } from "@/lib/session";

export type RequiredAdminRole = "ADMIN" | "SUPER_ADMIN";
export interface AdminPrincipal {
  id: string;
  email: string;
  name: string | null;
  role: RequiredAdminRole;
}

export class AdminAccessError extends Error {
  constructor(public readonly status: 401 | 403, public readonly code: string, message: string) {
    super(message);
    this.name = "AdminAccessError";
  }
}

/** Defense-in-depth for every privileged handler. Middleware rejects obvious
 * anonymous requests; this guard reloads current account state and role. */
export async function requireAdmin(minimumRole: RequiredAdminRole = "ADMIN"): Promise<AdminPrincipal> {
  const session = await getAdminSession();
  if (!session) throw new AdminAccessError(401, "ADMIN_AUTH_REQUIRED", "Administrator authentication is required.");

  const admin = await prisma.adminUser.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, name: true, role: true, isDisabled: true },
  });
  if (!admin || admin.isDisabled) {
    throw new AdminAccessError(401, "ADMIN_SESSION_INVALID", "This administrator session is no longer valid.");
  }
  if (minimumRole === "SUPER_ADMIN" && admin.role !== "SUPER_ADMIN") {
    throw new AdminAccessError(403, "SUPER_ADMIN_REQUIRED", "Super administrator access is required.");
  }

  return { id: admin.id, email: admin.email, name: admin.name, role: admin.role };
}

export function adminAccessErrorResponse(error: unknown): NextResponse | null {
  if (!(error instanceof AdminAccessError)) return null;
  return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
}

export function adminAuditData(
  admin: AdminPrincipal,
  action: string,
  metadata: Record<string, string | number | boolean | null> = {}
) {
  return {
    action,
    metadata: {
      adminUserId: admin.id,
      adminEmail: admin.email,
      adminRole: admin.role,
      ...metadata,
    } as Prisma.InputJsonObject,
  };
}
