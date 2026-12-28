import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";
import { INTEGRATION_REGISTRY } from "@/lib/integration-registry";

export async function GET() {
  try {
    await requireAdmin();
    const rows = await prisma.integrationCredential.findMany();
    const byKey = new Map(rows.map((row) => [row.key, row]));
    const integrations = INTEGRATION_REGISTRY.map((entry) => {
      const existing = byKey.get(entry.key);
      return {
        key: entry.key,
        label: entry.label,
        category: entry.category,
        isConfigured: Boolean(existing?.value) || Boolean(process.env[entry.key]),
        isDatabaseConfigured: Boolean(existing?.value),
        testSupported: Boolean(entry.providerName),
        lastTestedAt: existing?.lastTestedAt ?? null,
        lastTestOk: existing?.lastTestOk ?? null,
        lastTestError: existing?.lastTestError ?? null,
      };
    });
    return NextResponse.json({ integrations });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Integration status could not be loaded." }, { status: 500 });
  }
}
