import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const rawDays = req.nextUrl.searchParams.get("days") ?? "30";
    if (!/^\d+$/.test(rawDays)) return NextResponse.json({ error: "days must be a whole number between 1 and 365." }, { status: 400 });
    const days = Number(rawDays);
    if (days < 1 || days > 365) return NextResponse.json({ error: "days must be between 1 and 365." }, { status: 400 });
    const since = new Date(Date.now() - days * 86_400_000);

    const [byProvider, totals, daily, activeSubscriptions] = await Promise.all([
      prisma.usage.groupBy({ by: ["provider"], where: { createdAt: { gte: since } }, _sum: { estimatedCost: true, creditsSpent: true }, _count: true }),
      prisma.usage.aggregate({ where: { createdAt: { gte: since } }, _sum: { estimatedCost: true } }),
      prisma.$queryRaw<{ day: string; cost: number }[]>`
        SELECT to_char(date_trunc('day', "createdAt"), 'YYYY-MM-DD') as day,
               SUM("estimatedCost")::float as cost
        FROM "Usage"
        WHERE "createdAt" >= ${since}
        GROUP BY 1 ORDER BY 1 ASC
      `,
      prisma.subscription.findMany({ where: { status: "ACTIVE" }, select: { plan: { select: { priceMonthlyCents: true } } } }),
    ]);

    const currentMrrUsd = activeSubscriptions.reduce((sum, subscription) => sum + subscription.plan.priceMonthlyCents, 0) / 100;
    const estimatedAiCostUsd = Number(totals._sum.estimatedCost ?? 0);
    return NextResponse.json({
      windowDays: days,
      currentMrrUsd,
      estimatedAiCostUsd,
      estimatedContributionUsd: currentMrrUsd - estimatedAiCostUsd,
      byProvider: byProvider.map((provider) => ({ provider: provider.provider, costUsd: Number(provider._sum.estimatedCost ?? 0), creditsSpent: provider._sum.creditsSpent ?? 0, requests: provider._count })),
      daily,
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Usage data could not be loaded." }, { status: 500 });
  }
}
