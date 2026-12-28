import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { z } from "zod";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

const Schema = z.object({ workspaceId: z.string().min(1), suspended: z.boolean() }).strict();

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid workspace state." }, { status: 400 });
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { id: userId } = await params;
    const membership = await prisma.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId: parsed.data.workspaceId } },
      select: { workspace: { select: { id: true, name: true } } },
    });
    if (!membership) return NextResponse.json({ error: "Workspace membership not found." }, { status: 404 });

    const [, workspace] = await prisma.$transaction([
      prisma.auditLog.create({ data: adminAuditData(admin, parsed.data.suspended ? "WORKSPACE_SUSPENDED" : "WORKSPACE_RESUMED", { targetUserId: userId, workspaceId: membership.workspace.id, workspaceName: membership.workspace.name }) }),
      prisma.workspace.update({ where: { id: membership.workspace.id }, data: { isSuspended: parsed.data.suspended } }),
    ]);
    return NextResponse.json({ workspace });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Workspace state could not be changed." }, { status: 500 });
  }
}
