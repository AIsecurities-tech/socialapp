import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";
import { getIntegrationDefinition } from "@/lib/integration-registry";

export async function PUT(request: Request, props: { params: Promise<{ key: string }> }) {
  try {
    const admin = await requireAdmin();
    if (admin.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Permission denied." }, { status: 403 });

    const params = await props.params;
    const key = params.key;
    const def = getIntegrationDefinition(key);
    if (!def) return NextResponse.json({ error: "Unknown integration key." }, { status: 404 });

    const body = await request.json();
    const value = body.value === "" ? null : body.value;

    await prisma.integrationCredential.upsert({
      where: { key },
      update: { value, label: def.label, category: def.category },
      create: { key, label: def.label, category: def.category, value },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Could not update integration." }, { status: 500 });
  }
}
