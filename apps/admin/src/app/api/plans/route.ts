import { NextRequest, NextResponse } from "next/server";
import { Prisma, prisma } from "@socialapp/db";
import { z } from "zod";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

const NonNegativeLimit = z.number().int().min(0).max(10_000_000);
const PlanSchema = z.object({
  name: z.string().trim().min(2).max(40).regex(/^[A-Z][A-Z0-9_-]*$/),
  priceMonthlyCents: NonNegativeLimit,
  priceMonthlyUsdCents: NonNegativeLimit.nullable().optional(),
  credits: NonNegativeLimit,
  textGenLimit: NonNegativeLimit,
  imageGenLimit: NonNegativeLimit,
  videoGenLimit: NonNegativeLimit,
  voiceGenLimit: NonNegativeLimit,
  maxPlatforms: z.number().int().min(1).max(50),
  maxBrands: z.number().int().min(1).max(10_000),
  maxUsers: z.number().int().min(1).max(100_000),
  storageMb: NonNegativeLimit,
  automationEnabled: z.boolean().default(false),
  advancedAiEnabled: z.boolean().default(false),
}).strict();

export async function GET() {
  try {
    await requireAdmin();
    const plans = await prisma.plan.findMany({ orderBy: { priceMonthlyCents: "asc" } });
    return NextResponse.json({ plans });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Plans could not be loaded." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const parsed = PlanSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Plan settings are invalid.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const plan = await prisma.$transaction(async (tx) => {
      const created = await tx.plan.create({ data: parsed.data });
      await tx.auditLog.create({ data: adminAuditData(admin, "PLAN_CREATED", { planId: created.id, planName: created.name }) });
      return created;
    });
    return NextResponse.json({ plan }, { status: 201 });
  } catch (error) {
    const accessResponse = adminAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "A plan with this name already exists." }, { status: 409 });
    return NextResponse.json({ error: "Plan could not be created." }, { status: 500 });
  }
}

const UsdPriceSchema = z.object({ id: z.string().min(1), priceMonthlyUsdCents: NonNegativeLimit.nullable() }).strict();

/** SUPER_ADMIN sets or clears a plan's USD price (cents per month). */
export async function PATCH(req: NextRequest) {
  const parsed = UsdPriceSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "USD price is invalid.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const plan = await prisma.$transaction(async (tx) => {
      const updated = await tx.plan.update({ where: { id: parsed.data.id }, data: { priceMonthlyUsdCents: parsed.data.priceMonthlyUsdCents } });
      await tx.auditLog.create({ data: adminAuditData(admin, "PLAN_USD_PRICE_UPDATED", { planId: updated.id, planName: updated.name, priceMonthlyUsdCents: updated.priceMonthlyUsdCents }) });
      return updated;
    });
    return NextResponse.json({ plan });
  } catch (error) {
    const accessResponse = adminAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return NextResponse.json({ error: "Plan not found." }, { status: 404 });
    return NextResponse.json({ error: "USD price could not be updated." }, { status: 500 });
  }
}
