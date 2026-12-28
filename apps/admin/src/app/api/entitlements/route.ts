import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    await requireAdmin();
    const entitlements = await prisma.entitlement.findMany({
      include: {
        planLimits: { include: { plan: true } }
      },
      orderBy: { key: "asc" }
    });
    
    return NextResponse.json({ entitlements });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Entitlements could not be loaded." }, { status: 500 });
  }
}

const CreateEntitlementSchema = z.object({
  key: z.string().min(1).max(120),
  description: z.string().optional().nullable(),
  planLimits: z.array(z.object({
    planId: z.string().min(1),
    limit: z.number().min(0)
  })).default([])
}).strict();

export async function POST(req: NextRequest) {
  const parsed = CreateEntitlementSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the entitlement details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { key, description, planLimits } = parsed.data;

    // Validate plans
    if (planLimits.length > 0) {
      const planIds = planLimits.map(p => p.planId);
      const plans = await prisma.plan.findMany({ where: { id: { in: planIds } } });
      if (plans.length !== planIds.length) {
        return NextResponse.json({ error: "One or more plans not found" }, { status: 404 });
      }
    }

    const entitlement = await prisma.$transaction(async (tx) => {
      const created = await tx.entitlement.create({
        data: {
          key,
          description,
          planLimits: {
            create: planLimits.map(pl => ({ planId: pl.planId, limit: pl.limit }))
          }
        },
        include: { planLimits: true }
      });

      await tx.auditLog.create({
        data: adminAuditData(admin, "admin.entitlement_created", { entitlementId: created.id, key })
      });

      return created;
    });

    return NextResponse.json({ entitlement }, { status: 201 });
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "An entitlement with this key already exists." }, { status: 409 });
    }
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The entitlement could not be saved." }, { status: 500 });
  }
}
