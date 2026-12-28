import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    await requireAdmin();
    const features = await prisma.feature.findMany({
      include: {
        capabilities: { include: { capability: true } }
      },
      orderBy: { key: "asc" }
    });
    
    return NextResponse.json({ features });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Features could not be loaded." }, { status: 500 });
  }
}

const CreateFeatureSchema = z.object({
  key: z.string().min(1).max(120),
  description: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  capabilities: z.array(z.string()).default([])
}).strict();

export async function POST(req: NextRequest) {
  const parsed = CreateFeatureSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the feature details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { key, description, isActive, capabilities } = parsed.data;

    if (capabilities.length > 0) {
      const caps = await prisma.capability.findMany({ where: { id: { in: capabilities } } });
      if (caps.length !== capabilities.length) {
        return NextResponse.json({ error: "One or more capabilities not found" }, { status: 404 });
      }
    }

    const feature = await prisma.$transaction(async (tx) => {
      const created = await tx.feature.create({
        data: {
          key,
          description,
          isActive,
          capabilities: {
            create: capabilities.map(capId => ({ capabilityId: capId }))
          }
        },
        include: { capabilities: true }
      });

      await tx.auditLog.create({
        data: adminAuditData(admin, "admin.feature_created", { featureId: created.id, key })
      });

      return created;
    });

    return NextResponse.json({ feature }, { status: 201 });
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "A feature with this key already exists." }, { status: 409 });
    }
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The feature could not be saved." }, { status: 500 });
  }
}
