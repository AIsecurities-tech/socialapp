import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";
import { listFeatureFlags } from "@/lib/platform-registry";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ flags: await listFeatureFlags() });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Feature flags could not be loaded." }, { status: 500 });
  }
}

const PatchSchema = z
  .object({
    key: z.string().min(1).max(120),
    isEnabled: z.boolean(),
    workspaceIds: z.array(z.string().min(1)).max(200).optional(),
  })
  .strict();

/** Toggling a capability is a privileged change, so it requires SUPER_ADMIN. */
export async function PATCH(req: NextRequest) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the flag payload and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const existing = await prisma.featureFlag.findUnique({ where: { key: parsed.data.key } });
    if (!existing) {
      return NextResponse.json({ error: "That feature flag does not exist.", code: "FLAG_NOT_FOUND" }, { status: 404 });
    }

    const flag = await prisma.featureFlag.update({
      where: { key: parsed.data.key },
      data: {
        isEnabled: parsed.data.isEnabled,
        workspaceIds: parsed.data.workspaceIds ?? existing.workspaceIds,
        updatedBy: admin.id,
      },
    });

    await prisma.auditLog.create({
      data: adminAuditData(admin, parsed.data.isEnabled ? "admin.flag_enabled" : "admin.flag_disabled", {
        key: flag.key,
        scopedWorkspaces: flag.workspaceIds.length,
      }),
    });

    return NextResponse.json({ flag: { key: flag.key, isEnabled: flag.isEnabled, workspaceIds: flag.workspaceIds } });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The flag could not be updated." }, { status: 500 });
  }
}
