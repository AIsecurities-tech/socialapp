import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

const CapabilityEnum = z.enum(["TEXT", "VISION", "IMAGE", "VIDEO", "VOICE"]);

const CreateModelSchema = z.object({
  providerId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
  capability: CapabilityEnum,
  isActive: z.boolean().default(true),
  capabilities: z.array(z.string()).default([]), // IDs from the Capability table
}).strict();

export async function GET() {
  try {
    await requireAdmin();
    const models = await prisma.aIModel.findMany({
      include: {
        provider: true,
        modelCapabilities: { include: { capability: true } },
      },
      orderBy: { name: "asc" }
    });
    return NextResponse.json({ models });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Models could not be loaded." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const parsed = CreateModelSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the model details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { providerId, name, capability, isActive, capabilities } = parsed.data;

    // Verify Provider
    const provider = await prisma.aIProvider.findUnique({ where: { id: providerId } });
    if (!provider) return NextResponse.json({ error: "Provider not found" }, { status: 404 });

    // Verify custom Capabilities
    const foundCaps = await prisma.capability.findMany({ where: { id: { in: capabilities } } });
    if (foundCaps.length !== capabilities.length) {
      return NextResponse.json({ error: "One or more capabilities not found" }, { status: 404 });
    }

    const model = await prisma.$transaction(async (tx) => {
      const created = await tx.aIModel.create({
        data: {
          providerId,
          name,
          capability,
          isActive,
          modelCapabilities: {
            create: capabilities.map((capId) => ({ capabilityId: capId }))
          }
        },
        include: { modelCapabilities: true }
      });

      await tx.auditLog.create({
        data: adminAuditData(admin, "admin.ai_model_created", { modelId: created.id, name: created.name })
      });

      return created;
    });

    return NextResponse.json({ model }, { status: 201 });
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "A model with this name already exists for this provider." }, { status: 409 });
    }
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The model could not be saved." }, { status: 500 });
  }
}
