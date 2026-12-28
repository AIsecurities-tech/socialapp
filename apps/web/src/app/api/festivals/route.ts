import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";

export async function GET() {
  try {
    await requireWorkspaceContext();
    
    const festivals = await prisma.festival.findMany({
      orderBy: { date: "asc" },
      // Optional: where: { date: { gte: new Date() } } to only show upcoming
    });

    return NextResponse.json({ festivals });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Failed to fetch festivals" }, { status: 500 });
  }
}
