import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

/** Prompt templates with their full version history. */
export async function GET() {
  try {
    await requireAdmin();
    const templates = await prisma.promptTemplate.findMany({
      orderBy: { key: "asc" },
      select: {
        id: true,
        key: true,
        versions: {
          orderBy: { versionNumber: "desc" },
          select: {
            id: true, versionNumber: true, systemPrompt: true, userPrompt: true, variables: true,
            isActive: true, createdAt: true,
          },
        },
      },
    });

    return NextResponse.json({
      templates: templates.map((template) => ({
        ...template,
        activeVersion: template.versions.find((version) => version.isActive)?.versionNumber ?? null,
      })),
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Prompts could not be loaded." }, { status: 500 });
  }
}

const CreateVersionSchema = z
  .object({
    key: z.string().trim().min(2).max(120).regex(/^[a-z0-9_.-]+$/, "Use lowercase letters, numbers, dots, dashes, or underscores."),
    systemPrompt: z.string().trim().min(10).max(20000),
    userPrompt: z.string().trim().max(20000).optional(),
    variables: z.array(z.string()).default([]),
    isActive: z.boolean().default(false),
  })
  .strict();

/**
 * Adds a new version to a prompt template, creating the template if needed.
 *
 * Versions are append-only: an existing body is never overwritten, so a bad
 * prompt can always be rolled back to the version that worked.
 */
export async function POST(req: NextRequest) {
  const parsed = CreateVersionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the prompt details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { key, systemPrompt, userPrompt, variables, isActive } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      const template = await tx.promptTemplate.upsert({
        where: { key },
        create: { key },
        update: {},
        select: { id: true },
      });

      const latest = await tx.promptVersion.findFirst({
        where: { templateId: template.id },
        orderBy: { versionNumber: "desc" },
        select: { versionNumber: true },
      });

      if (isActive) {
        await tx.promptVersion.updateMany({
          where: { templateId: template.id, isActive: true },
          data: { isActive: false },
        });
      }

      return tx.promptVersion.create({
        data: {
          templateId: template.id,
          versionNumber: (latest?.versionNumber ?? 0) + 1,
          systemPrompt,
          userPrompt: userPrompt || "",
          variables,
          isActive,
        },
        select: { id: true, versionNumber: true, isActive: true },
      });
    });

    await prisma.auditLog.create({
      data: adminAuditData(admin, "admin.prompt_version_created", { key, version: result.versionNumber, isActive: result.isActive }),
    });

    return NextResponse.json({ version: result }, { status: 201 });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The prompt version could not be saved." }, { status: 500 });
  }
}

const ActivateSchema = z.object({ versionId: z.string().min(1) }).strict();

/** Promotes one version to ACTIVE and archives the previous active version. */
export async function PATCH(req: NextRequest) {
  const parsed = ActivateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide the version to activate." }, { status: 400 });

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const version = await prisma.promptVersion.findUnique({
      where: { id: parsed.data.versionId },
      select: { id: true, templateId: true, versionNumber: true, template: { select: { key: true } } },
    });
    if (!version) return NextResponse.json({ error: "That prompt version does not exist." }, { status: 404 });

    await prisma.$transaction([
      prisma.promptVersion.updateMany({
        where: { templateId: version.templateId, isActive: true },
        data: { isActive: false },
      }),
      prisma.promptVersion.update({ where: { id: version.id }, data: { isActive: true } }),
      prisma.auditLog.create({
        data: adminAuditData(admin, "admin.prompt_version_activated", {
          key: version.template.key,
          version: version.versionNumber,
        }),
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The version could not be activated." }, { status: 500 });
  }
}
