import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PostStatus, SocialPlatform, prisma } from "@socialapp/db";
import { apiAccessErrorResponse, requireWorkspaceContext } from "@/lib/api-auth";
import { enqueuePostGeneration } from "@/lib/enqueue-generation";

const Schema = z
  .object({
    action: z.enum(["APPROVE", "REJECT", "REPURPOSE"]),
    postIds: z.array(z.string().min(1)).min(1).max(100),
  })
  .strict();

export async function POST(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Select at least one item and a valid action." }, { status: 400 });
  }

  try {
    const context = await requireWorkspaceContext();
    if (context.role === "VIEWER") {
      return NextResponse.json({ error: "Editor access is required." }, { status: 403 });
    }

    const { action, postIds } = parsed.data;
    const nextStatus: PostStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";

    const owned = await prisma.post.findMany({
      where: { id: { in: postIds }, brand: { workspaceId: context.workspaceId } },
      select: { id: true, status: true },
    });

    const eligible = owned.filter((post) => post.status === "REVIEW").map((post) => post.id);
    const skipped = owned.filter((post) => post.status !== "REVIEW").map((post) => post.id);
    const notFound = postIds.filter((id) => !owned.some((post) => post.id === id));

    if (action === "REPURPOSE") {
      const fullOwned = await prisma.post.findMany({
        where: { id: { in: postIds }, brand: { workspaceId: context.workspaceId } },
        include: { brand: true, variants: true, media: true },
      });

      const ALL_PLATFORMS = ["INSTAGRAM", "FACEBOOK", "LINKEDIN", "X"];
      
      for (const post of fullOwned) {
        const existingPlatforms = post.variants.map((v) => v.platform);
        const missingPlatforms = ALL_PLATFORMS.filter((p) => !existingPlatforms.includes(p as SocialPlatform));

        for (const targetPlatform of missingPlatforms) {
          await enqueuePostGeneration({
            workspaceId: context.workspaceId,
            brandId: post.brandId,
            planId: context.planId ?? "free",
            contentType: "PROMOTIONAL",
            platform: targetPlatform as unknown as SocialPlatform,
            objective: "Repurpose existing content into a " + targetPlatform + " format",
            specialInstructions: "Adapt the style to fit " + targetPlatform + ". Ensure it feels native to the platform.",
          }).catch(console.error);
        }
      }

      return NextResponse.json({ action, updated: fullOwned.length, skipped: 0, notFound });
    }

    if (eligible.length > 0) {
      await prisma.$transaction([
        prisma.post.updateMany({ where: { id: { in: eligible } }, data: { status: nextStatus } }),
        prisma.auditLog.createMany({
          data: eligible.map((postId) => ({
            workspaceId: context.workspaceId,
            userId: context.userId,
            action: action === "APPROVE" ? "POST_APPROVED" : "POST_REJECTED",
            metadata: { postId, via: "bulk" },
          })),
        }),
      ]);
    }

    return NextResponse.json({
      action,
      updated: eligible.length,
      skipped: skipped.length,
      notFound: notFound.length,
    });
  } catch (error) {
    const accessResponse = apiAccessErrorResponse(error);
    if (accessResponse) return accessResponse;
    return NextResponse.json({ error: "The bulk action could not be completed." }, { status: 500 });
  }
}
