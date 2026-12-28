import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const action = req.nextUrl.searchParams.get("action")?.trim().slice(0, 100);
    const logs = await prisma.auditLog.findMany({
      where: action ? { action: { contains: action, mode: "insensitive" } } : undefined,
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, action: true, metadata: true, createdAt: true, workspaceId: true },
    });
    return NextResponse.json({ logs, truncated: logs.length === 200 });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Audit events could not be loaded." }, { status: 500 });
  }
}
