import { NextResponse } from "next/server";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, requireAdmin } from "@/lib/admin-auth";

interface Check {
  name: string;
  status: "OK" | "DEGRADED" | "DOWN" | "NOT_CONFIGURED";
  detail: string;
  latencyMs?: number;
}

/**
 * Live system health.
 *
 * Each dependency is actually exercised. Anything that cannot be probed is
 * reported as NOT_CONFIGURED rather than assumed healthy.
 */
export async function GET() {
  try {
    await requireAdmin();
    const checks: Check[] = [];

    // Database — a real round trip, timed.
    const dbStart = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      checks.push({ name: "PostgreSQL", status: "OK", detail: "Query round trip succeeded.", latencyMs: Date.now() - dbStart });
    } catch (error) {
      checks.push({
        name: "PostgreSQL",
        status: "DOWN",
        detail: error instanceof Error ? error.message : "The database did not respond.",
        latencyMs: Date.now() - dbStart,
      });
    }

    // Redis — probed through the queue connection if one is configured.
    if (!process.env.REDIS_URL) {
      checks.push({ name: "Redis", status: "NOT_CONFIGURED", detail: "REDIS_URL is not set, so no queue is available." });
    } else {
      const redisStart = Date.now();
      try {
        const { default: IORedis } = await import("ioredis");
        const client = new IORedis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, connectTimeout: 3000, lazyConnect: true });
        await client.connect();
        const pong = await client.ping();
        await client.quit();
        checks.push({
          name: "Redis",
          status: pong === "PONG" ? "OK" : "DEGRADED",
          detail: `PING returned ${pong}.`,
          latencyMs: Date.now() - redisStart,
        });
      } catch (error) {
        checks.push({
          name: "Redis",
          status: "DOWN",
          detail: error instanceof Error ? error.message : "Redis did not respond.",
          latencyMs: Date.now() - redisStart,
        });
      }
    }

    // Worker — inferred from job movement, never asserted.
    const lastJob = await prisma.job.findFirst({
      where: { status: { in: ["SUCCESS", "FAILED", "RUNNING", "DEAD_LETTER"] } },
      orderBy: { updatedAt: "desc" },
      select: { updatedAt: true },
    });
    const queuedCount = await prisma.job.count({ where: { status: "QUEUED" } });
    if (!lastJob) {
      checks.push({
        name: "Background worker",
        status: "NOT_CONFIGURED",
        detail: "No job has been processed yet, so worker activity cannot be confirmed.",
      });
    } else {
      const minutes = Math.round((Date.now() - lastJob.updatedAt.getTime()) / 60000);
      const stalled = queuedCount > 0 && minutes > 10;
      checks.push({
        name: "Background worker",
        status: stalled ? "DEGRADED" : "OK",
        detail: stalled
          ? `${queuedCount} job(s) are queued but nothing has moved for ${minutes} minutes.`
          : `Last job state change ${minutes} minute(s) ago; ${queuedCount} queued.`,
      });
    }

    const [providers, providerHealth, credentials, deadLetters] = await Promise.all([
      prisma.aIProvider.findMany({
        orderBy: { priority: "asc" },
        select: { id: true, name: true, isActive: true, apiKeyEnvVar: true, priority: true, capabilities: true },
      }),
      prisma.providerHealth.findMany({
        orderBy: { windowStart: "desc" },
        take: 200,
        select: { providerId: true, windowStart: true, requests: true, errors: true, timeouts: true, avgLatencyMs: true },
      }),
      prisma.integrationCredential.findMany({
        orderBy: { label: "asc" },
        select: { key: true, label: true, category: true, lastTestedAt: true, lastTestOk: true, lastTestError: true },
      }),
      prisma.job.count({ where: { status: "DEAD_LETTER" } }),
    ]);

    const healthByProvider = new Map<string, { requests: number; errors: number; timeouts: number; latency: number; windows: number }>();
    for (const row of providerHealth) {
      const current = healthByProvider.get(row.providerId) ?? { requests: 0, errors: 0, timeouts: 0, latency: 0, windows: 0 };
      current.requests += row.requests;
      current.errors += row.errors;
      current.timeouts += row.timeouts;
      current.latency += row.avgLatencyMs;
      current.windows += 1;
      healthByProvider.set(row.providerId, current);
    }

    return NextResponse.json({
      checkedAt: new Date().toISOString(),
      checks,
      deadLetterJobs: deadLetters,
      providers: providers.map((provider) => {
        const stats = healthByProvider.get(provider.id);
        const keyPresent = provider.apiKeyEnvVar ? Boolean(process.env[provider.apiKeyEnvVar]) : false;
        return {
          id: provider.id,
          name: provider.name,
          isActive: provider.isActive,
          priority: provider.priority,
          capabilities: provider.capabilities,
          apiKeyEnvVar: provider.apiKeyEnvVar,
          /** Presence of the env var only. The value is never read into the response. */
          credentialPresent: keyPresent,
          requests: stats?.requests ?? 0,
          errors: stats?.errors ?? 0,
          timeouts: stats?.timeouts ?? 0,
          avgLatencyMs: stats && stats.windows > 0 ? Math.round(stats.latency / stats.windows) : null,
          hasHealthData: Boolean(stats),
        };
      }),
      credentials,
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Health could not be checked." }, { status: 500 });
  }
}
