import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { getAdapter } from "@socialapp/core";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { id } = await params;
    const provider = await prisma.aIProvider.findUnique({ where: { id } });
    if (!provider) return NextResponse.json({ error: "Provider not found." }, { status: 404 });

    const result = await Promise.race([
      getAdapter(provider.name).healthCheck(),
      new Promise<never>((_resolve, reject) => setTimeout(() => reject(new Error("timeout")), 10_000)),
    ]);
    const safeError = result.ok ? null : "Provider credentials or connectivity check failed.";
    const windowStart = new Date();
    windowStart.setSeconds(0, 0);
    await prisma.$transaction([
      prisma.providerHealth.upsert({
        where: { providerId_windowStart: { providerId: id, windowStart } },
        create: { providerId: id, windowStart, requests: 1, errors: result.ok ? 0 : 1, avgLatencyMs: result.latencyMs },
        update: { requests: { increment: 1 }, errors: { increment: result.ok ? 0 : 1 }, avgLatencyMs: result.latencyMs },
      }),
      prisma.auditLog.create({ data: adminAuditData(admin, "AI_PROVIDER_TESTED", { providerId: id, providerName: provider.name, outcome: result.ok ? "verified" : "failed" }) }),
    ]);
    return NextResponse.json({ ok: result.ok, latencyMs: result.latencyMs, error: safeError ?? undefined });
  } catch (error) {
    const accessResponse = adminAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ ok: false, error: "Provider test failed safely." }, { status: 502 });
  }
}
