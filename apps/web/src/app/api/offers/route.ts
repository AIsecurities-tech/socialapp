import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";

export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    
    const brandKnowledge = await prisma.brandKnowledge.findUnique({
      where: { brandId: context.brandId }
    });

    const offers = Array.isArray(brandKnowledge?.offers) ? brandKnowledge!.offers : [];

    return NextResponse.json({ offers });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Failed to fetch offers" }, { status: 500 });
  }
}
