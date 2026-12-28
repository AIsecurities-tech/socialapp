import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";

export const dynamic = "force-dynamic";

/** Unauthenticated liveness probe. Reports dependency state only — never
 * counts, configuration values, or any operational data. */
export async function GET() {
  let database: "ok" | "unavailable" = "ok";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "unavailable";
  }

  const healthy = database === "ok";
  return NextResponse.json(
    { status: healthy ? "ok" : "degraded", surface: "admin", checks: { database }, timestamp: new Date().toISOString() },
    { status: healthy ? 200 : 503 }
  );
}
