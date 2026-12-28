import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { requireWorkspaceContext, apiAccessErrorResponse } from "@/lib/api-auth";

export async function GET() {
  try {
    const context = await requireWorkspaceContext();
    
    const products = await prisma.product.findMany({
      where: {
        brand: {
          workspaceId: context.workspaceId,
          id: context.brandId,
        }
      },
      orderBy: { name: "asc" }
    });

    return NextResponse.json({ products });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}
