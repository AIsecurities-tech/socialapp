import { NextRequest, NextResponse } from "next/server";
import { Prisma, prisma } from "@socialapp/db";
import { z } from "zod";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

const PatchSchema = z.object({
  isActive: z.boolean().optional(),
  priority: z.number().int().min(1).max(1000).optional(),
  costPerUnit: z.number().min(0).max(10_000).optional(),
  rateLimit: z.number().int().min(1).max(1_000_000).nullable().optional(),
  capabilities: z.array(z.enum(["TEXT", "VISION", "IMAGE", "VIDEO", "VOICE"])).min(1).optional(),
  apiKeyEnvVar: z.string().trim().regex(/^[A-Z][A-Z0-9_]{2,80}$/).nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "No supported changes were provided.");

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provider update is invalid.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { id } = await params;
    const provider = await prisma.$transaction(async (tx) => {
      const before = await tx.aIProvider.findUnique({ where: { id } });
      if (!before) return null;
      const updated = await tx.aIProvider.update({ where: { id }, data: parsed.data });
      await tx.auditLog.create({ data: adminAuditData(admin, "AI_PROVIDER_UPDATED", { providerId: id, providerName: before.name, changedFields: Object.keys(parsed.data).join(",") }) });
      return updated;
    });
    if (!provider) return NextResponse.json({ error: "Provider not found." }, { status: 404 });
    return NextResponse.json({ provider });
  } catch (error) {
    const accessResponse = adminAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Provider could not be updated." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { id } = await params;
    const provider = await prisma.aIProvider.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!provider) return NextResponse.json({ error: "Provider not found." }, { status: 404 });

    const references = await prisma.aIRoutingRule.count({ where: { OR: [{ primaryId: id }, { fallback1Id: id }, { fallback2Id: id }] } });
    if (references > 0) return NextResponse.json({ error: "Provider is referenced by routing rules and cannot be deleted." }, { status: 409 });

    await prisma.$transaction([
      prisma.aIProvider.delete({ where: { id } }),
      prisma.auditLog.create({ data: adminAuditData(admin, "AI_PROVIDER_DELETED", { providerId: id, providerName: provider.name }) }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const accessResponse = adminAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") return NextResponse.json({ error: "Provider is still referenced and cannot be deleted." }, { status: 409 });
    return NextResponse.json({ error: "Provider could not be deleted." }, { status: 500 });
  }
}
