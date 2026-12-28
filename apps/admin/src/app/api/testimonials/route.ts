import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

/**
 * Testimonials shown on the public landing page.
 *
 * Nothing is published by default: a quote appears on the site only after an
 * operator explicitly marks it published, so the landing page never shows a
 * customer voice that was not approved.
 */
export async function GET() {
  try {
    await requireAdmin();
    const testimonials = await prisma.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
    return NextResponse.json({
      testimonials,
      publishedCount: testimonials.filter((testimonial) => testimonial.isPublished).length,
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Testimonials could not be loaded." }, { status: 500 });
  }
}

const CreateSchema = z
  .object({
    authorName: z.string().trim().min(2).max(120),
    authorRole: z.string().trim().max(120).optional(),
    company: z.string().trim().max(120).optional(),
    quote: z.string().trim().min(20).max(1000),
    sortOrder: z.number().int().min(0).max(999).default(100),
    isPublished: z.boolean().default(false),
  })
  .strict();

export async function POST(req: NextRequest) {
  const parsed = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Check the testimonial details and try again.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const testimonial = await prisma.testimonial.create({
      data: {
        authorName: parsed.data.authorName,
        authorRole: parsed.data.authorRole || null,
        company: parsed.data.company || null,
        quote: parsed.data.quote,
        sortOrder: parsed.data.sortOrder,
        isPublished: parsed.data.isPublished,
      },
    });

    await prisma.auditLog.create({
      data: adminAuditData(admin, "admin.testimonial_created", {
        testimonialId: testimonial.id,
        published: testimonial.isPublished,
      }),
    });

    return NextResponse.json({ testimonial }, { status: 201 });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The testimonial could not be created." }, { status: 500 });
  }
}

const PatchSchema = z
  .object({
    id: z.string().min(1),
    isPublished: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .strict()
  .refine((value) => value.isPublished !== undefined || value.sortOrder !== undefined, "Nothing to update.");

export async function PATCH(req: NextRequest) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a change to apply." }, { status: 400 });

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const existing = await prisma.testimonial.findUnique({ where: { id: parsed.data.id }, select: { id: true, authorName: true } });
    if (!existing) return NextResponse.json({ error: "That testimonial does not exist." }, { status: 404 });

    const testimonial = await prisma.testimonial.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.isPublished !== undefined ? { isPublished: parsed.data.isPublished } : {}),
        ...(parsed.data.sortOrder !== undefined ? { sortOrder: parsed.data.sortOrder } : {}),
      },
    });

    await prisma.auditLog.create({
      data: adminAuditData(admin, "admin.testimonial_updated", {
        testimonialId: testimonial.id,
        published: testimonial.isPublished,
      }),
    });

    return NextResponse.json({ testimonial });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The testimonial could not be updated." }, { status: 500 });
  }
}

const DeleteSchema = z.object({ id: z.string().min(1) }).strict();

export async function DELETE(req: NextRequest) {
  const parsed = DeleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide the testimonial to remove." }, { status: 400 });

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const existing = await prisma.testimonial.findUnique({ where: { id: parsed.data.id }, select: { id: true } });
    if (!existing) return NextResponse.json({ error: "That testimonial does not exist." }, { status: 404 });

    await prisma.$transaction([
      prisma.testimonial.delete({ where: { id: existing.id } }),
      prisma.auditLog.create({ data: adminAuditData(admin, "admin.testimonial_deleted", { testimonialId: existing.id }) }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The testimonial could not be removed." }, { status: 500 });
  }
}
