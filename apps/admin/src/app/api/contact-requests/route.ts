import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

/** Contact and demo requests submitted from the public site. */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const statusParam = req.nextUrl.searchParams.get("status")?.toUpperCase();
    const status = (["NEW", "IN_REVIEW", "CLOSED"] as const).find((candidate) => candidate === statusParam);
    const typeParam = req.nextUrl.searchParams.get("type")?.toUpperCase();
    const type = (["CONTACT", "DEMO"] as const).find((candidate) => candidate === typeParam);

    const [requests, byStatus, byType] = await Promise.all([
      prisma.contactRequest.findMany({
        where: { ...(status ? { status } : {}), ...(type ? { type } : {}) },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.contactRequest.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.contactRequest.groupBy({ by: ["type"], _count: { _all: true } }),
    ]);

    return NextResponse.json({
      requests,
      byStatus: Object.fromEntries(byStatus.map((row) => [row.status, row._count._all])),
      byType: Object.fromEntries(byType.map((row) => [row.type, row._count._all])),
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Requests could not be loaded." }, { status: 500 });
  }
}

const PatchSchema = z.object({ id: z.string().min(1), status: z.enum(["NEW", "IN_REVIEW", "CLOSED"]) }).strict();

export async function PATCH(req: NextRequest) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide the request and a valid status." }, { status: 400 });

  try {
    const admin = await requireAdmin();
    const existing = await prisma.contactRequest.findUnique({ where: { id: parsed.data.id }, select: { id: true, email: true } });
    if (!existing) return NextResponse.json({ error: "That request does not exist." }, { status: 404 });

    const updated = await prisma.contactRequest.update({
      where: { id: existing.id },
      data: { status: parsed.data.status },
      select: { id: true, status: true, updatedAt: true },
    });

    await prisma.auditLog.create({
      data: adminAuditData(admin, "admin.contact_request_updated", { requestId: updated.id, status: updated.status }),
    });

    return NextResponse.json({ request: updated });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The request could not be updated." }, { status: 500 });
  }
}
