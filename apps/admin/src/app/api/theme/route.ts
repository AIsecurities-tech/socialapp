import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { z } from "zod";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";
import { DEFAULT_THEME, RESET_SCOPES, defaultsForScope, type ResetScope } from "@/lib/theme-defaults";

const DISPLAY_FONTS = ["Fraunces", "Playfair Display", "Space Grotesk", "Sora", "DM Serif Display", "Cormorant"] as const;
const BODY_FONTS = ["Inter", "DM Sans", "Poppins", "Sora", "Work Sans", "Manrope"] as const;
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const Schema = z.object({
  colorPrimary: Hex.optional(), colorAccent: Hex.optional(), colorSurface: Hex.optional(), colorSurfaceDk: Hex.optional(),
  colorInk: Hex.optional(), colorInkDk: Hex.optional(), fontDisplay: z.enum(DISPLAY_FONTS).optional(), fontBody: z.enum(BODY_FONTS).optional(),
  radiusPx: z.number().int().min(4).max(24).optional(),
  // GET returns `logoUrl: null` when unset and the editor echoes the object
  // back, so null must be accepted as "no logo" rather than rejected.
  logoUrl: z.string().url().or(z.literal("")).nullable().optional(),
  faviconEmoji: z.string().min(1).max(8).optional(),
  siteName: z.string().trim().min(1).max(60).optional(), tagline: z.string().trim().min(1).max(180).optional(),
}).strict();
const EDITABLE_SELECT = {
  colorPrimary: true, colorAccent: true, colorSurface: true, colorSurfaceDk: true, colorInk: true, colorInkDk: true,
  fontDisplay: true, fontBody: true, radiusPx: true, logoUrl: true, faviconEmoji: true, siteName: true, tagline: true,
} as const;

export async function GET() {
  try {
    await requireAdmin();
    const theme = await prisma.themeSetting.upsert({
      where: { id: "active" },
      create: { id: "active", ...DEFAULT_THEME },
      update: {},
      select: EDITABLE_SELECT,
    });
    // The editor compares against these to show which values differ from the
    // shipped defaults, and to offer a per-section reset.
    return NextResponse.json({ theme, defaults: DEFAULT_THEME });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Theme could not be loaded." }, { status: 500 });
  }
}

const ResetSchema = z.object({ scope: z.enum(Object.keys(RESET_SCOPES) as [ResetScope, ...ResetScope[]]) }).strict();

/**
 * Restores one scope of the active theme to its shipped default.
 *
 * Scoped rather than all-or-nothing so resetting fonts cannot silently discard a
 * carefully chosen palette. The reset is recorded in the audit log with the scope.
 */
export async function POST(req: NextRequest) {
  const parsed = ResetSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose a valid reset scope.", fields: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const patch = defaultsForScope(parsed.data.scope);

    const theme = await prisma.$transaction(async (tx) => {
      const updated = await tx.themeSetting.upsert({
        where: { id: "active" },
        create: { id: "active", ...DEFAULT_THEME, ...patch, updatedBy: admin.id },
        update: { ...patch, updatedBy: admin.id },
        select: EDITABLE_SELECT,
      });
      await tx.auditLog.create({
        data: adminAuditData(admin, "ACTIVE_THEME_RESET", {
          scope: parsed.data.scope,
          resetFields: Object.keys(patch).join(","),
        }),
      });
      return updated;
    });

    return NextResponse.json({ theme, defaults: DEFAULT_THEME, scope: parsed.data.scope });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Theme could not be reset." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Theme settings are invalid.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const { logoUrl, ...rest } = parsed.data;
    const updateData = { ...rest, ...(logoUrl !== undefined ? { logoUrl: logoUrl || null } : {}), updatedBy: admin.id };
    const theme = await prisma.$transaction(async (tx) => {
      const updated = await tx.themeSetting.upsert({ where: { id: "active" }, create: { id: "active", ...updateData }, update: updateData, select: EDITABLE_SELECT });
      await tx.auditLog.create({ data: adminAuditData(admin, "ACTIVE_THEME_UPDATED", { changedFields: Object.keys(parsed.data).join(",") }) });
      return updated;
    });
    return NextResponse.json({ theme, defaults: DEFAULT_THEME });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Theme could not be updated." }, { status: 500 });
  }
}
