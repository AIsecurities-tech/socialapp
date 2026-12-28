import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";
import { FeatureDisabledError, assertFeatureEnabled, isFeatureEnabled } from "@/lib/feature-flags";

/** Automations for the current brand, with recent run history. */
export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    const [automations, plan] = await Promise.all([
      prisma.automation.findMany({
        where: { brandId: context.brandId },
        select: {
          id: true, name: true, cronExpr: true, recipe: true, isActive: true, createdAt: true,
          runs: {
            orderBy: { startedAt: "desc" },
            take: 10,
            select: { id: true, status: true, startedAt: true, finishedAt: true, log: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.subscription.findUnique({
        where: { workspaceId: context.workspaceId },
        select: { plan: { select: { name: true, automationEnabled: true } } },
      }),
    ]);

    const runs = automations
      .flatMap((automation) => automation.runs.map((run) => ({ ...run, automationName: automation.name })))
      .sort((left, right) => new Date(right.startedAt).getTime() - new Date(left.startedAt).getTime())
      .slice(0, 25);

    // Both gates must pass for the UI to offer creation: the plan must include
    // automation, and the platform flag must be on.
    const platformEnabled = await isFeatureEnabled("client.automation", {
      workspaceId: context.workspaceId,
      fallback: true,
    });

    return NextResponse.json({
      automations,
      runs,
      automationEnabled: (plan?.plan.automationEnabled ?? false) && platformEnabled,
      planName: plan?.plan.name ?? null,
      platformEnabled,
    });
  } catch (error) {
    return apiAccessErrorResponse(error) ?? NextResponse.json({ error: "Automations could not be loaded." }, { status: 500 });
  }
}

const CRON_PATTERN = /^(\S+\s+){4}\S+$/;

const CreateSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    cronExpr: z.string().trim().regex(CRON_PATTERN, "Use a five-field cron expression, for example 0 8 * * 1."),
    recipe: z
      .object({
        contentType: z.enum([
          "PROMOTIONAL", "EDUCATIONAL", "PRODUCT", "SERVICE", "TESTIMONIAL", "ANNOUNCEMENT",
          "FESTIVAL", "SEASONAL", "LOCAL_EVENT", "QUESTION", "POLL", "STORY", "REEL", "TIKTOK", "CAROUSEL", "AD",
        ]),
        platform: z.enum(["INSTAGRAM", "FACEBOOK", "TIKTOK", "LINKEDIN", "X", "PINTEREST", "GOOGLE_BUSINESS"]),
        count: z.number().int().min(1).max(30),
        tone: z.string().trim().max(80).optional(),
        objective: z.string().trim().min(3).max(240),
      })
      .strict(),
  })
  .strict();

/** Creates an automation. Requires a plan where automation is enabled. */
export async function POST(req: NextRequest) {
  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the automation details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const context = await requireWorkspaceContext();
    await assertFeatureEnabled(
      "client.automation",
      context.workspaceId,
      "Automation is turned off for this platform."
    );

    const subscription = await prisma.subscription.findUnique({
      where: { workspaceId: context.workspaceId },
      select: { plan: { select: { name: true, automationEnabled: true } } },
    });

    if (!subscription?.plan.automationEnabled) {
      return NextResponse.json(
        {
          error: `Automation is not included in the ${subscription?.plan.name ?? "current"} plan.`,
          code: "AUTOMATION_NOT_IN_PLAN",
        },
        { status: 403 }
      );
    }

    const automation = await prisma.automation.create({
      data: {
        brandId: context.brandId,
        name: parsed.data.name,
        cronExpr: parsed.data.cronExpr,
        recipe: parsed.data.recipe,
        isActive: true,
      },
      select: { id: true, name: true, cronExpr: true, recipe: true, isActive: true, createdAt: true },
    });

    await prisma.auditLog.create({
      data: {
        workspaceId: context.workspaceId,
        userId: context.userId,
        action: "automation.created",
        metadata: { automationId: automation.id, name: automation.name },
      },
    });

    return NextResponse.json({ automation }, { status: 201 });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof FeatureDisabledError) {
      return NextResponse.json({ error: error.message, code: "FEATURE_DISABLED" }, { status: 403 });
    }
    return NextResponse.json({ error: "Automation could not be created." }, { status: 500 });
  }
}
