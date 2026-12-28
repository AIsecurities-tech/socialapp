import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

/** Administrator accounts. Password hashes are never included in the response. */
export async function GET() {
  try {
    await requireAdmin();
    const admins = await prisma.adminUser.findMany({
      orderBy: [{ role: "asc" }, { email: "asc" }],
      select: { id: true, email: true, name: true, role: true, isDisabled: true, lastLoginAt: true, createdAt: true },
    });
    return NextResponse.json({
      admins,
      superAdminCount: admins.filter((admin) => admin.role === "SUPER_ADMIN" && !admin.isDisabled).length,
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Administrators could not be loaded." }, { status: 500 });
  }
}

const PatchSchema = z
  .object({
    id: z.string().min(1),
    isDisabled: z.boolean().optional(),
    role: z.enum(["ADMIN", "SUPER_ADMIN"]).optional(),
  })
  .strict()
  .refine((value) => value.isDisabled !== undefined || value.role !== undefined, "Nothing to update.");

/**
 * Enables, disables, or re-roles an administrator.
 *
 * Two guards apply: you cannot act on your own account, and the platform always
 * keeps at least one enabled super administrator so nobody can lock everyone out.
 */
export async function PATCH(req: NextRequest) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a change to apply." }, { status: 400 });

  try {
    const actor = await requireAdmin("SUPER_ADMIN");
    const target = await prisma.adminUser.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, email: true, role: true, isDisabled: true },
    });
    if (!target) return NextResponse.json({ error: "That administrator does not exist." }, { status: 404 });

    if (target.id === actor.id) {
      return NextResponse.json(
        { error: "You cannot change your own role or access. Ask another super administrator.", code: "SELF_MODIFY_BLOCKED" },
        { status: 409 }
      );
    }

    const willBeDisabled = parsed.data.isDisabled ?? target.isDisabled;
    const willBeRole = parsed.data.role ?? target.role;
    const losesSuperAdmin = target.role === "SUPER_ADMIN" && !target.isDisabled && (willBeDisabled || willBeRole !== "SUPER_ADMIN");

    if (losesSuperAdmin) {
      const remaining = await prisma.adminUser.count({
        where: { role: "SUPER_ADMIN", isDisabled: false, id: { not: target.id } },
      });
      if (remaining === 0) {
        return NextResponse.json(
          { error: "This is the last enabled super administrator and cannot be removed.", code: "LAST_SUPER_ADMIN" },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.adminUser.update({
      where: { id: target.id },
      data: {
        ...(parsed.data.isDisabled !== undefined ? { isDisabled: parsed.data.isDisabled } : {}),
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
      },
      select: { id: true, email: true, role: true, isDisabled: true },
    });

    await prisma.auditLog.create({
      data: adminAuditData(actor, "admin.administrator_updated", {
        targetId: updated.id,
        targetEmail: updated.email,
        role: updated.role,
        isDisabled: updated.isDisabled,
      }),
    });

    return NextResponse.json({ admin: updated });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The administrator could not be updated." }, { status: 500 });
  }
}
