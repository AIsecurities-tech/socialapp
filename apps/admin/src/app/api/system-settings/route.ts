import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";
import { listSystemSettings, validateSettingValue } from "@/lib/platform-registry";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ settings: await listSystemSettings() });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "System settings could not be loaded." }, { status: 500 });
  }
}

const PatchSchema = z.object({ key: z.string().min(1).max(120), value: z.string().max(2000) }).strict();

export async function PATCH(req: NextRequest) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the setting payload and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const setting = await prisma.systemSetting.findUnique({ where: { key: parsed.data.key } });
    if (!setting) {
      return NextResponse.json({ error: "That setting does not exist.", code: "SETTING_NOT_FOUND" }, { status: 404 });
    }

    const problem = validateSettingValue(setting.kind, parsed.data.value);
    if (problem) {
      return NextResponse.json({ error: "That value is not valid for this setting.", fields: { value: [problem] } }, { status: 400 });
    }

    const updated = await prisma.systemSetting.update({
      where: { key: setting.key },
      data: { value: parsed.data.value, updatedBy: admin.id },
    });

    await prisma.auditLog.create({
      data: adminAuditData(admin, "admin.setting_updated", { key: updated.key, kind: updated.kind }),
    });

    return NextResponse.json({ setting: { key: updated.key, value: updated.value, updatedAt: updated.updatedAt } });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The setting could not be saved." }, { status: 500 });
  }
}
