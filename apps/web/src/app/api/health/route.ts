import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { redis } from "@socialapp/core";

export const dynamic = "force-dynamic";

/** Phase 0 health gate. Reports real dependency state: the endpoint returns 503
 * when a required dependency is unreachable so a load balancer never routes
 * traffic to an instance that cannot serve requests. */
export async function GET() {
  const checks: Record<string, "ok" | "unavailable"> = {};

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "unavailable";
  }

  try {
    await redis.ping();
    checks.redis = "ok";
  } catch {
    checks.redis = "unavailable";
  }

  const healthy = Object.values(checks).every((state) => state === "ok");
  return NextResponse.json(
    { status: healthy ? "ok" : "degraded", surface: "web", checks, timestamp: new Date().toISOString() },
    { status: healthy ? 200 : 503 }
  );
}
