import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";

export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    
    // Fetch campaigns for this workspace's active brand
    // Ordered by newest first
    const campaigns = await prisma.campaign.findMany({
      where: {
        brand: {
          workspaceId: context.workspaceId,
          id: context.brandId,
        }
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        posts: {
          include: {
            variants: true,
            media: true
          }
        }
      }
    });

    return NextResponse.json({ campaigns });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Failed to fetch campaigns" }, { status: 500 });
  }
}
