import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

const OPERATIONS = ["TEXT_GENERATION", "IMAGE_GENERATION", "VIDEO_GENERATION", "VOICE_GENERATION", "TRANSLATION", "AI_ANALYSIS"] as const;

/** Per-plan provider routing with primary and two fallbacks. */
export async function GET() {
  try {
    await requireAdmin();
    const [rules, plans, providers] = await Promise.all([
      prisma.aIRoutingRule.findMany({
        orderBy: [{ planId: "asc" }, { operation: "asc" }],
        select: {
          id: true, planId: true, operation: true, primaryId: true, fallback1Id: true, fallback2Id: true,
          updatedAt: true,
          plan: { select: { name: true } },
          primary: { select: { name: true, isActive: true } },
        },
      }),
      prisma.plan.findMany({ where: { isActive: true }, orderBy: { priceMonthlyCents: "asc" }, select: { id: true, name: true } }),
      prisma.aIProvider.findMany({
        orderBy: { priority: "asc" },
        select: { id: true, name: true, isActive: true, capabilities: true, apiKeyEnvVar: true },
      }),
    ]);

    const providerNames = new Map(providers.map((provider) => [provider.id, provider.name]));

    return NextResponse.json({
      operations: OPERATIONS,
      plans,
      providers: providers.map((provider) => ({
        ...provider,
        credentialPresent: provider.apiKeyEnvVar ? Boolean(process.env[provider.apiKeyEnvVar]) : false,
      })),
      rules: rules.map((rule) => ({
        id: rule.id,
        planId: rule.planId,
        planName: rule.plan.name,
        operation: rule.operation,
        primaryId: rule.primaryId,
        primaryName: rule.primary.name,
        primaryActive: rule.primary.isActive,
        fallback1Id: rule.fallback1Id,
        fallback1Name: rule.fallback1Id ? providerNames.get(rule.fallback1Id) ?? null : null,
        fallback2Id: rule.fallback2Id,
        fallback2Name: rule.fallback2Id ? providerNames.get(rule.fallback2Id) ?? null : null,
        updatedAt: rule.updatedAt,
      })),
      /** Plan/operation pairs with no rule fall back to provider priority order. */
      missing: plans.flatMap((plan) =>
        OPERATIONS.filter((operation) => !rules.some((rule) => rule.planId === plan.id && rule.operation === operation)).map(
          (operation) => ({ planId: plan.id, planName: plan.name, operation })
        )
      ),
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Routing rules could not be loaded." }, { status: 500 });
  }
}

const UpsertSchema = z
  .object({
    planId: z.string().min(1),
    operation: z.enum(OPERATIONS),
    primaryId: z.string().min(1),
    fallback1Id: z.string().min(1).nullable().optional(),
    fallback2Id: z.string().min(1).nullable().optional(),
  })
  .strict()
  .refine((value) => value.fallback1Id !== value.primaryId, {
    path: ["fallback1Id"],
    message: "The first fallback must differ from the primary provider.",
  })
  .refine((value) => !value.fallback2Id || (value.fallback2Id !== value.primaryId && value.fallback2Id !== value.fallback1Id), {
    path: ["fallback2Id"],
    message: "The second fallback must differ from the primary and first fallback.",
  });

export async function PUT(req: NextRequest) {
  const parsed = UpsertSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the routing rule and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { planId, operation, primaryId, fallback1Id, fallback2Id } = parsed.data;

    // Every referenced provider must exist, so a rule can never point at nothing.
    const ids = [primaryId, fallback1Id, fallback2Id].filter((value): value is string => Boolean(value));
    const found = await prisma.aIProvider.findMany({ where: { id: { in: ids } }, select: { id: true } });
    if (found.length !== new Set(ids).size) {
      return NextResponse.json({ error: "One of the selected providers does not exist.", code: "PROVIDER_NOT_FOUND" }, { status: 400 });
    }
    const plan = await prisma.plan.findUnique({ where: { id: planId }, select: { id: true, name: true } });
    if (!plan) return NextResponse.json({ error: "That plan does not exist.", code: "PLAN_NOT_FOUND" }, { status: 400 });

    const rule = await prisma.aIRoutingRule.upsert({
      where: { planId_operation: { planId, operation } },
      create: { planId, operation, primaryId, fallback1Id: fallback1Id ?? null, fallback2Id: fallback2Id ?? null },
      update: { primaryId, fallback1Id: fallback1Id ?? null, fallback2Id: fallback2Id ?? null },
      select: { id: true },
    });

    await prisma.auditLog.create({
      data: adminAuditData(admin, "admin.routing_rule_saved", { plan: plan.name, operation, primaryId }),
    });

    return NextResponse.json({ ruleId: rule.id });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The routing rule could not be saved." }, { status: 500 });
  }
}
