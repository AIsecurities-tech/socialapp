import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    await requireAdmin();
    const overrides = await prisma.workspaceAIOverride.findMany({
      include: {
        workspace: { select: { name: true } },
        qualityTier: true,
        model: { include: { provider: true } }
      },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ overrides });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Overrides could not be loaded." }, { status: 500 });
  }
}

const CreateOverrideSchema = z.object({
  workspaceId: z.string().min(1),
  featureKey: z.string().min(1),
  qualityTierId: z.string().optional().nullable(),
  modelId: z.string().optional().nullable(),
  reason: z.string().optional().nullable(),
}).strict().refine(data => data.qualityTierId || data.modelId, {
  message: "Either Quality Tier or Model must be specified for an override."
});

export async function POST(req: NextRequest) {
  const parsed = CreateOverrideSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the override details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { workspaceId, featureKey, qualityTierId, modelId, reason } = parsed.data;

    const workspace = await prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!workspace) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });

    const feature = await prisma.feature.findUnique({
      where: { key: featureKey },
      include: { capabilities: { include: { capability: true } } }
    });
    if (!feature) return NextResponse.json({ error: "Feature not found" }, { status: 404 });

    // Validate Model Override Capabilities
    if (modelId) {
      const model = await prisma.aIModel.findUnique({
        where: { id: modelId },
        include: { modelCapabilities: true }
      });
      if (!model) return NextResponse.json({ error: "Model not found" }, { status: 404 });
      
      const requiredCaps = feature.capabilities.map(c => c.capabilityId);
      const modelCaps = model.modelCapabilities.map(c => c.capabilityId);
      const missingCaps = requiredCaps.filter(req => !modelCaps.includes(req));
      
      if (missingCaps.length > 0) {
        return NextResponse.json({ 
          error: "Capability mismatch", 
          detail: `The selected model is missing capabilities required by this feature: ${missingCaps.join(", ")}` 
        }, { status: 422 });
      }
    }

    if (qualityTierId) {
      const tier = await prisma.qualityTier.findUnique({ where: { id: qualityTierId } });
      if (!tier) return NextResponse.json({ error: "Quality Tier not found" }, { status: 404 });
    }

    const override = await prisma.$transaction(async (tx) => {
      const created = await tx.workspaceAIOverride.upsert({
        where: { workspaceId_featureKey: { workspaceId, featureKey } },
        create: { workspaceId, featureKey, qualityTierId: qualityTierId || null, modelId: modelId || null, reason: reason || null },
        update: { qualityTierId: qualityTierId || null, modelId: modelId || null, reason: reason || null }
      });

      await tx.auditLog.create({
        data: adminAuditData(admin, "admin.workspace_override_saved", { workspaceId, featureKey, modelId: modelId || null, qualityTierId: qualityTierId || null })
      });

      return created;
    });

    return NextResponse.json({ override }, { status: 201 });
  } catch (error: any) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The override could not be saved." }, { status: 500 });
  }
}
