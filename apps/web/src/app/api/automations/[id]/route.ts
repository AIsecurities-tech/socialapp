import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { ApiAccessError, apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";

/** Resolves an automation only inside the caller's own workspace. */
async function requireOwnedAutomation(id: string) {
  const context = await requireWorkspaceContext();
  const automation = await prisma.automation.findUnique({
    where: { id },
    select: { id: true, name: true, brandId: true, brand: { select: { workspaceId: true } } },
  });

  if (!automation || automation.brand.workspaceId !== context.workspaceId) {
    throw new ApiAccessError(404, "AUTOMATION_NOT_FOUND", "Automation not found.");
  }

  return { context, automation };
}

const PatchSchema = z.object({ isActive: z.boolean() }).strict();

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Send isActive as true or false." }, { status: 400 });
  }

  try {
    const { id } = await params;
    const { context, automation } = await requireOwnedAutomation(id);
    const updated = await prisma.automation.update({
      where: { id: automation.id },
      data: { isActive: parsed.data.isActive },
      select: { id: true, isActive: true },
    });

    await prisma.auditLog.create({
      data: {
        workspaceId: context.workspaceId,
        userId: context.userId,
        action: parsed.data.isActive ? "automation.enabled" : "automation.paused",
        metadata: { automationId: automation.id, name: automation.name },
      },
    });

    return NextResponse.json({ automation: updated });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Automation could not be updated." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { context, automation } = await requireOwnedAutomation(id);
    await prisma.automation.delete({ where: { id: automation.id } });
    await prisma.auditLog.create({
      data: {
        workspaceId: context.workspaceId,
        userId: context.userId,
        action: "automation.deleted",
        metadata: { automationId: automation.id, name: automation.name },
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Automation could not be deleted." }, { status: 500 });
  }
}
