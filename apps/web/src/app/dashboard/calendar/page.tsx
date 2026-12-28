import { prisma } from "@socialapp/db";
import { requireWorkspaceContext } from "@/lib/api-auth";
import { formatDateParam, readCalendarState } from "@/lib/calendar-view";
import { CalendarClient } from "./client";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function CalendarPage(props: { searchParams: Promise<SearchParams> }) {
  const context = await requireWorkspaceContext();
  const searchParams = await props.searchParams;
  // Same parser as the client, so the first HTML already shows the URL's view and anchor.
  const first = (name: string) => {
    const value = searchParams[name];
    return (Array.isArray(value) ? value[0] : value) ?? null;
  };
  const today = new Date();
  const state = readCalendarState({ get: first }, today);

  // Posts load brand-wide (not per anchor range): the list view shows every post and
  // view/date changes stay client-side without a server round trip.
  const posts = await prisma.post.findMany({
    where: { brandId: context.brandId },
    select: {
      id: true,
      contentType: true,
      status: true,
      scheduledAt: true,
      createdAt: true,
      updatedAt: true,
      variants: {
        orderBy: [{ isSelected: "desc" }, { createdAt: "asc" }],
        select: { id: true, platform: true, caption: true, hashtags: true, language: true, isSelected: true },
      },
      media: {
        orderBy: { createdAt: "asc" },
        select: { id: true, type: true, url: true, provider: true },
      },
    },
    orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
    take: 250,
  });

  const serializedPosts = posts.map((post) => ({
    ...post,
    scheduledAt: post.scheduledAt?.toISOString() ?? null,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
  }));

  return (
    <CalendarClient
      posts={serializedPosts}
      brandName={context.brandName}
      initialView={state.view}
      initialDate={state.isToday ? null : formatDateParam(state.anchor)}
      todayKey={formatDateParam(today)}
    />
  );
}
