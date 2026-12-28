import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";

export async function GET(req: Request) {
  try {
    const context = await requireWorkspaceContext();
    const url = new URL(req.url);
    const take = parseInt(url.searchParams.get("take") || "20");
    const skip = parseInt(url.searchParams.get("skip") || "0");

    const history = await prisma.aIGenerationRecord.findMany({
      where: { workspaceId: context.workspaceId },
      orderBy: { createdAt: "desc" },
      take,
      skip,
      select: {
        id: true,
        featureKey: true,
        status: true,
        creditsConsumed: true,
        createdAt: true,
        outputReferences: true,
      }
    });

    const total = await prisma.aIGenerationRecord.count({
      where: { workspaceId: context.workspaceId }
    });

    return NextResponse.json({ history, total });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    console.error("GET /api/ai-history error", error);
    return NextResponse.json({ error: "Failed to load history" }, { status: 500 });
  }
}
