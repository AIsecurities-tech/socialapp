import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireClientIdentity } from "@/lib/api-auth";

const SelectVariantSchema = z.object({ variantId: z.string().min(1) }).strict();

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const parsed = SelectVariantSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Select a valid content variant." }, { status: 400 });
  }

  try {
    const user = await requireClientIdentity();
    const { id: postId } = await params;
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { brand: { select: { workspaceId: true } } },
    });
    if (!post) return NextResponse.json({ error: "Content not found." }, { status: 404 });

    const membership = await prisma.membership.findUnique({
      where: { userId_workspaceId: { userId: user.id, workspaceId: post.brand.workspaceId } },
      select: { id: true },
    });
    if (!membership) return NextResponse.json({ error: "Content not found." }, { status: 404 });

    const variant = await prisma.postVariant.findFirst({
      where: { id: parsed.data.variantId, postId },
      select: { id: true },
    });
    if (!variant) return NextResponse.json({ error: "Variant not found." }, { status: 404 });

    await prisma.$transaction([
      prisma.postVariant.updateMany({ where: { postId }, data: { isSelected: false } }),
      prisma.postVariant.update({ where: { id: variant.id }, data: { isSelected: true } }),
    ]);

    return NextResponse.json({ ok: true, postId, variantId: variant.id });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "The selected variant could not be saved." }, { status: 500 });
  }
}
