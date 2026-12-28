import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { getAdapter } from "@socialapp/core";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";
import { getIntegrationDefinition } from "@/lib/integration-registry";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { key } = await params;
    const definition = getIntegrationDefinition(key);
    if (!definition) return NextResponse.json({ error: "Unknown integration key." }, { status: 404 });

    const dbCred = await prisma.integrationCredential.findUnique({ where: { key: definition.key } });
    const configured = Boolean(dbCred?.value) || Boolean(process.env[definition.key]);
    if (!configured) {
      await persistResult(definition, false, "Configuration is absent.", admin, configured);
      return NextResponse.json({ ok: false, code: "NOT_CONFIGURED", error: "Configuration is absent." });
    }
    if (!definition.providerName) {
      await persistResult(definition, null, "Live connection testing is not implemented for this integration.", admin, configured);
      return NextResponse.json(
        { ok: false, code: "CONNECTION_TEST_UNAVAILABLE", error: "Configuration is present, but a live connection test is not implemented." },
        { status: 501 }
      );
    }

    const result = await withTimeout(getAdapter(definition.providerName).healthCheck(), 10_000);
    const safeError = result.ok ? null : "Provider credentials or connectivity check failed.";
    await persistResult(definition, result.ok, safeError, admin, configured);
    return NextResponse.json({ ok: result.ok, latencyMs: result.latencyMs, error: safeError ?? undefined });
  } catch (error) {
    const accessResponse = adminAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Connection test failed safely.", code: "CONNECTION_TEST_FAILED" }, { status: 502 });
  }
}

async function persistResult(
  definition: NonNullable<ReturnType<typeof getIntegrationDefinition>>,
  ok: boolean | null,
  error: string | null,
  admin: Awaited<ReturnType<typeof requireAdmin>>,
  configured: boolean
) {
  await prisma.$transaction([
    prisma.integrationCredential.upsert({
      where: { key: definition.key },
      create: { key: definition.key, label: definition.label, category: definition.category, isConfigured: configured, lastTestedAt: new Date(), lastTestOk: ok, lastTestError: error },
      update: { isConfigured: configured, lastTestedAt: new Date(), lastTestOk: ok, lastTestError: error },
    }),
    prisma.auditLog.create({ data: adminAuditData(admin, "INTEGRATION_TESTED", { integrationKey: definition.key, outcome: ok === true ? "verified" : ok === false ? "failed" : "unsupported" }) }),
  ]);
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_resolve, reject) => setTimeout(() => reject(new Error("Connection test timed out.")), timeoutMs)),
  ]);
}
