import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    await requireAdmin();
    const policies = await prisma.routingPolicy.findMany({
      include: {
        qualityTier: true,
        primaryModel: { include: { provider: true } },
        fallbackModel: { include: { provider: true } }
      },
      orderBy: [{ qualityTierId: "asc" }, { featureKey: "asc" }]
    });

    const qualityTiers = await prisma.qualityTier.findMany();
    const features = await prisma.feature.findMany({ include: { capabilities: { include: { capability: true } } }});
    const models = await prisma.aIModel.findMany({ include: { provider: true, modelCapabilities: { include: { capability: true } } }});

    return NextResponse.json({ policies, qualityTiers, features, models });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Routing policies could not be loaded." }, { status: 500 });
  }
}

const CreatePolicySchema = z.object({
  qualityTierId: z.string().min(1),
  featureKey: z.string().min(1),
  primaryModelId: z.string().min(1),
  fallbackModelId: z.string().optional().nullable(),
}).strict();

export async function POST(req: NextRequest) {
  const parsed = CreatePolicySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the routing policy and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { qualityTierId, featureKey, primaryModelId, fallbackModelId } = parsed.data;

    // Validate Feature and Required Capabilities
    const feature = await prisma.feature.findUnique({
      where: { key: featureKey },
      include: { capabilities: { include: { capability: true } } }
    });
    if (!feature) return NextResponse.json({ error: "Feature not found" }, { status: 404 });
    const requiredCaps = feature.capabilities.map(c => c.capabilityId);

    // Validate Model
    const model = await prisma.aIModel.findUnique({
      where: { id: primaryModelId },
      include: { modelCapabilities: true }
    });
    if (!model) return NextResponse.json({ error: "Primary model not found" }, { status: 404 });
    
    // STRICT VALIDATION: Never allow an admin configuration to create an invalid model-capability combination.
    const modelCaps = model.modelCapabilities.map(c => c.capabilityId);
    const missingCaps = requiredCaps.filter(req => !modelCaps.includes(req));
    
    if (missingCaps.length > 0) {
      return NextResponse.json({ 
        error: "Capability mismatch", 
        detail: `The selected model is missing capabilities required by this feature: ${missingCaps.join(", ")}` 
      }, { status: 422 });
    }

    if (fallbackModelId) {
      const fallback = await prisma.aIModel.findUnique({
        where: { id: fallbackModelId },
        include: { modelCapabilities: true }
      });
      if (!fallback) return NextResponse.json({ error: "Fallback model not found" }, { status: 404 });
      const fallbackCaps = fallback.modelCapabilities.map(c => c.capabilityId);
      const fallbackMissing = requiredCaps.filter(req => !fallbackCaps.includes(req));
      if (fallbackMissing.length > 0) {
        return NextResponse.json({ 
          error: "Capability mismatch", 
          detail: `The fallback model is missing capabilities required by this feature: ${fallbackMissing.join(", ")}` 
        }, { status: 422 });
      }
    }

    const policy = await prisma.$transaction(async (tx) => {
      const created = await tx.routingPolicy.upsert({
        where: { qualityTierId_featureKey: { qualityTierId, featureKey } },
        create: { qualityTierId, featureKey, primaryModelId, fallbackModelId: fallbackModelId || null },
        update: { primaryModelId, fallbackModelId: fallbackModelId || null }
      });

      await tx.auditLog.create({
        data: adminAuditData(admin, "admin.routing_policy_saved", { qualityTierId, featureKey, primaryModelId })
      });

      return created;
    });

    return NextResponse.json({ policy }, { status: 201 });
  } catch (error: any) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The routing policy could not be saved." }, { status: 500 });
  }
}
