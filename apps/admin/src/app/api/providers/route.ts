import { NextRequest, NextResponse } from "next/server";
import { Prisma, prisma } from "@socialapp/db";
import { listRegisteredProviderNames } from "@socialapp/core";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";
import { z } from "zod";

const Capability = z.enum(["TEXT", "VISION", "IMAGE", "VIDEO", "VOICE"]);
const CreateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  apiKeyEnvVar: z.string().trim().regex(/^[A-Z][A-Z0-9_]{2,80}$/).optional(),
  capabilities: z.array(Capability).min(1),
  priority: z.number().int().min(1).max(1000).default(100),
  costPerUnit: z.number().min(0).max(10_000).default(0),
  rateLimit: z.number().int().min(1).max(1_000_000).optional(),
}).strict();

export async function GET() {
  try {
    await requireAdmin();
    const rows = await prisma.aIProvider.findMany({
      include: { models: true, health: { orderBy: { windowStart: "desc" }, take: 1 } },
      orderBy: { priority: "asc" },
    });
    const providers = rows.map((provider) => ({
      ...provider,
      isConfigured: Boolean(provider.apiKeyEnvVar && process.env[provider.apiKeyEnvVar]),
      latestHealth: provider.health[0] ?? null,
      health: undefined,
    }));
    return NextResponse.json({ providers });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Providers could not be loaded." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provider settings are invalid.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    if (!listRegisteredProviderNames().includes(parsed.data.name)) {
      return NextResponse.json({ error: "A code adapter must be registered before this provider can be added." }, { status: 422 });
    }
    const provider = await prisma.$transaction(async (tx) => {
      const created = await tx.aIProvider.create({ data: parsed.data });
      await tx.auditLog.create({ data: adminAuditData(admin, "AI_PROVIDER_CREATED", { providerId: created.id, providerName: created.name }) });
      return created;
    });
    return NextResponse.json({ provider }, { status: 201 });
  } catch (error) {
    const accessResponse = adminAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "A provider with this name already exists." }, { status: 409 });
    return NextResponse.json({ error: "Provider could not be created." }, { status: 500 });
  }
}
