import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { DEFAULT_THEME } from "../../../theme-constants";

export async function GET() {
  const theme = await prisma.themeSetting.findUnique({ where: { id: "active" } });
  return NextResponse.json({ theme: theme ?? DEFAULT_THEME }, { headers: { "Cache-Control": "public, max-age=30" } });
}
