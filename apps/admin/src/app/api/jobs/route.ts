import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@socialapp/db";
import { adminAccessErrorResponse, adminAuditData, requireAdmin } from "@/lib/admin-auth";

const STATUSES = ["QUEUED", "RUNNING", "SUCCESS", "FAILED", "DEAD_LETTER"] as const;

/** Background job queue: current depth, failures, and recent entries. */
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const requested = req.nextUrl.searchParams.get("status")?.toUpperCase();
    const status = STATUSES.find((candidate) => candidate === requested);

    const [counts, jobs, oldestQueued] = await Promise.all([
      prisma.job.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.job.findMany({
        where: status ? { status } : undefined,
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true, queue: true, type: true, status: true, attempts: true, maxAttempts: true,
          error: true, createdAt: true, updatedAt: true,
          workspace: { select: { id: true, name: true } },
        },
      }),
      prisma.job.findFirst({
        where: { status: "QUEUED" },
        orderBy: { createdAt: "asc" },
        select: { createdAt: true },
      }),
    ]);

    const byStatus = Object.fromEntries(counts.map((row) => [row.status, row._count._all]));

    return NextResponse.json({
      jobs,
      byStatus,
      total: counts.reduce((sum, row) => sum + row._count._all, 0),
      oldestQueuedAt: oldestQueued?.createdAt ?? null,
      /** A worker is only reported as healthy when it has actually moved a job recently. */
      workerSignal: await workerSignal(),
    });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "Jobs could not be loaded." }, { status: 500 });
  }
}

async function workerSignal() {
  const latest = await prisma.job.findFirst({
    where: { status: { in: ["SUCCESS", "FAILED", "RUNNING", "DEAD_LETTER"] } },
    orderBy: { updatedAt: "desc" },
    select: { updatedAt: true },
  });
  if (!latest) {
    return { lastActivityAt: null, note: "No job has ever been processed, so worker activity cannot be confirmed." };
  }
  const minutesAgo = Math.round((Date.now() - latest.updatedAt.getTime()) / 60000);
  return {
    lastActivityAt: latest.updatedAt,
    note: `Last job state change was ${minutesAgo} minute${minutesAgo === 1 ? "" : "s"} ago.`,
  };
}

const RetrySchema = z.object({ id: z.string().min(1) }).strict();

/** Re-queues a failed job. Attempts are reset so the worker will pick it up again. */
export async function POST(req: NextRequest) {
  const parsed = RetrySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide the job to retry." }, { status: 400 });

  try {
    const admin = await requireAdmin("SUPER_ADMIN");
    const job = await prisma.job.findUnique({
      where: { id: parsed.data.id },
      select: { id: true, status: true, type: true },
    });
    if (!job) return NextResponse.json({ error: "That job does not exist." }, { status: 404 });
    if (job.status !== "FAILED" && job.status !== "DEAD_LETTER") {
      return NextResponse.json(
        { error: `Only failed jobs can be retried. This job is ${job.status}.`, code: "JOB_NOT_RETRYABLE" },
        { status: 409 }
      );
    }

    await prisma.$transaction([
      prisma.job.update({ where: { id: job.id }, data: { status: "QUEUED", attempts: 0, error: null } }),
      prisma.auditLog.create({ data: adminAuditData(admin, "admin.job_retried", { jobId: job.id, type: job.type }) }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return adminAccessErrorResponse(error) ?? NextResponse.json({ error: "The job could not be retried." }, { status: 500 });
  }
}
