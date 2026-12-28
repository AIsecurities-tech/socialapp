import Link from "next/link";
import { PageHeader } from "@/components/dashboard/PageShell";
import { ContentListClient } from "./ContentListClient";
import { requireWorkspaceContext } from "@/lib/api-auth";
import { prisma } from "@socialapp/db";

import { ContentTabs } from "./ContentTabs";

export default async function ContentLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams;
  const status = typeof params.status === "string" ? params.status.toUpperCase() : "";
  const context = await requireWorkspaceContext();

  let posts: any[] = [];
  let countsMap: Record<string, number> = {};
  let error: string | undefined;

  try {
    const VALID_STATUSES = ["DRAFT", "GENERATING", "REVIEW", "APPROVED", "SCHEDULED", "PUBLISHING", "PUBLISHED", "FAILED", "REJECTED"] as const;
    const resolvedStatus = VALID_STATUSES.find((candidate) => candidate === status);

    const [fetchedPosts, fetchedCounts] = await Promise.all([
      prisma.post.findMany({
        where: { brandId: context.brandId, ...(resolvedStatus ? { status: resolvedStatus } : {}) },
        select: {
          id: true,
          contentType: true,
          status: true,
          scheduledAt: true,
          createdAt: true,
          variants: {
            orderBy: [{ isSelected: "desc" }, { createdAt: "asc" }],
            select: { id: true, platform: true, caption: true, isSelected: true },
          },
          media: {
            orderBy: { createdAt: "asc" },
            select: { id: true, url: true },
          },
        },
        orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
        take: 250,
      }),
      prisma.post.groupBy({
        by: ["status"],
        where: { brandId: context.brandId },
        _count: { _all: true },
      })
    ]);

    posts = fetchedPosts.map(p => ({
      ...p,
      scheduledAt: p.scheduledAt?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString()
    }));
    countsMap = Object.fromEntries(fetchedCounts.map((row) => [row.status, row._count._all]));

  } catch (err) {
    error = err instanceof Error ? err.message : "Content could not be loaded.";
  }

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="All content"
        description={`Everything generated for ${context.brandName}, with server-enforced states.`}
        action={
          <Link href="/dashboard/create" className="rounded-lg bg-primary-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-primary-900">
            Create content
          </Link>
        }
      />

      <ContentTabs countsMap={countsMap} />

      <ContentListClient posts={posts} status={status} error={error} />
    </div>
  );
}
