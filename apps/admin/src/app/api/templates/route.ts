import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

const CONTENT_TYPES = [
  "PROMOTIONAL", "EDUCATIONAL", "PRODUCT", "SERVICE", "TESTIMONIAL", "ANNOUNCEMENT",
  "FESTIVAL", "SEASONAL", "LOCAL_EVENT", "QUESTION", "POLL", "STORY", "REEL", "TIKTOK", "CAROUSEL", "AD",
] as const;

const PLATFORMS = ["INSTAGRAM", "FACEBOOK", "TIKTOK", "LINKEDIN", "X", "PINTEREST", "GOOGLE_BUSINESS"] as const;

/** Industry content templates offered to clients during creation. */
export async function GET() {
  try {
    await requireAdmin();
    const templates = await prisma.contentTemplate.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    const categories = [...new Set(templates.map((template) => template.category))].sort();
    return NextResponse.json({ templates, categories });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Templates could not be loaded." }, { status: 500 });
  }
}

const CreateSchema = z
  .object({
    category: z.string().trim().min(2).max(80),
    name: z.string().trim().min(2).max(120),
    contentType: z.enum(CONTENT_TYPES),
    promptBody: z.string().trim().min(10).max(8000),
    captionStyle: z.string().trim().max(200).optional(),
    hashtags: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
    cta: z.string().trim().max(200).optional(),
    platform: z.enum(PLATFORMS).optional(),
  })
  .strict();

export async function POST(req: NextRequest) {
  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the template details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const template = await prisma.contentTemplate.create({
      data: {
        category: parsed.data.category,
        name: parsed.data.name,
        contentType: parsed.data.contentType,
        promptBody: parsed.data.promptBody,
        captionStyle: parsed.data.captionStyle || null,
        hashtags: parsed.data.hashtags,
        cta: parsed.data.cta || null,
        platform: parsed.data.platform ?? null,
      },
    });

    await prisma.auditLog.create({
      data: adminAuditData(admin, "admin.template_created", { templateId: template.id, name: template.name }),
    });

    return NextResponse.json({ template }, { status: 201 });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The template could not be created." }, { status: 500 });
  }
}

const DeleteSchema = z.object({ id: z.string().min(1) }).strict();

export async function DELETE(req: NextRequest) {
  const parsed = DeleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide the template to remove." }, { status: 400 });

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const template = await prisma.contentTemplate.findUnique({ where: { id: parsed.data.id }, select: { id: true, name: true } });
    if (!template) return NextResponse.json({ error: "That template does not exist." }, { status: 404 });

    await prisma.$transaction([
      prisma.contentTemplate.delete({ where: { id: template.id } }),
      prisma.auditLog.create({
        data: adminAuditData(admin, "admin.template_deleted", { templateId: template.id, name: template.name }),
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The template could not be removed." }, { status: 500 });
  }
}
