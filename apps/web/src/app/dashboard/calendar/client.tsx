"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CALENDAR_VIEWS, calendarHref, formatDateParam, parseCalendarView, parseDateParam, rangeLabel, shiftAnchor, startOfDay, startOfWeek, type CalendarView } from "@/lib/calendar-view";
import Link from "next/link";

type View = CalendarView;
interface Post {
  id: string;
  contentType: string;
  status: string;
  scheduledAt: string | null;
  createdAt: string;
  variants: Array<{ id: string; platform: string; caption: string | null; isSelected: boolean }>;
  media: Array<{ id: string; type: string; url: string; provider: string | null }>;
}

/** Valid `date` param as YYYY-MM-DD, or null (today). */
function urlDateKey(value: string | null): string | null {
  const parsed = parseDateParam(value);
  return parsed ? formatDateParam(parsed) : null;
}

export function CalendarClient({ posts, brandName, initialView, initialDate, todayKey }: {
  posts: Post[];
  brandName: string;
  /** Parsed on the server from the same URL, so the first render matches it. */
  initialView: View;
  initialDate: string | null;
  /** Server's today (YYYY-MM-DD); used when no date param is set so SSR and hydration agree. */
  todayKey: string;
}) {
  const search = useSearchParams();
  const urlView = parseCalendarView(search.get("view"));
  const urlDate = urlDateKey(search.get("date"));
  // Local copy so a click updates the button and view in the same render, even
  // if Next applies the pushed URL to useSearchParams a frame later. The URL
  // stays the source of truth: reload, Back and Forward resync it below.
  const [view, setView] = useState<View>(initialView);
  const [dateParam, setDateParam] = useState<string | null>(initialDate);
  useEffect(() => setView(urlView), [urlView]);
  useEffect(() => setDateParam(urlDate), [urlDate]);
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      setView(parseCalendarView(params.get("view")));
      setDateParam(urlDateKey(params.get("date")));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const anchorKey = dateParam ?? todayKey;
  const referenceDate = useMemo(() => parseDateParam(anchorKey) ?? startOfDay(new Date()), [anchorKey]);
  const router = useRouter();

  const loadPosts = () => {
    router.refresh();
  };

  const [filling, setFilling] = useState(false);
  const [fillError, setFillError] = useState<string | null>(null);
  const handleFillGaps = async () => {
    if (filling) return;
    setFilling(true);
    setFillError(null);
    try {
      const response = await fetch("/api/calendar/fill", { method: "POST" });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.filled !== 2) {
        setFillError(`${apiMessage(result, "Could not confirm that both drafts were queued.")} Check your content list before trying again.`);
        return;
      }
      router.refresh();
    } catch {
      setFillError("Could not confirm the request. Check your connection and content list before trying again.");
    } finally {
      setFilling(false);
    }
  };

  // Prev / Today / Next move the anchor client-side, like the view buttons: history.pushState
  // gives Back/Forward entries and the popstate listener above resyncs from the URL.
  const goToAnchor = (date: Date | null) => {
    const key = date ? formatDateParam(date) : null;
    if (key === dateParam) return;
    setDateParam(key);
    window.history.pushState(null, "", calendarHref(window.location.search, { view, date }));
  };
  const periodNoun = view === "week" ? "week" : "month";
  const periodDisabled = view === "list";
  const currentRange = rangeLabel(view, referenceDate);

  const monthCells = useMemo(() => buildMonthCells(referenceDate), [referenceDate]);
  const weekDates = useMemo(() => buildWeek(referenceDate), [referenceDate]);
  const sortedPosts = useMemo(() => [...posts].sort((left, right) => postTime(left) - postTime(right)), [posts]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary-700">{brandName || "Content workspace"}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink">Content calendar</h1>
          <p className="mt-2 text-sm text-ink-muted">Only persisted content is shown. Unscheduled work remains visible in list view.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-ink/10 bg-surface-raised p-1" aria-label="Calendar view" data-hydrated={hydrated ? "true" : undefined}>
            {CALENDAR_VIEWS.map((option) => <button key={option} type="button" aria-pressed={view === option} onClick={() => {
              // The view is client-only state: the posts are already loaded, so changing it
              // must not re-run the server page. router.push did, and the button, URL and
              // view only switched after that round trip. history.pushState updates
              // useSearchParams immediately and still creates a Back/Forward entry.
              if (option === view) return;
              setView(option);
              window.history.pushState(null, "", calendarHref(window.location.search, { view: option }));
            }} className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${view === option ? "bg-primary-100 text-primary-900" : "text-ink-muted hover:text-ink"}`}>{option}</button>)}
          </div>
          <button type="button" onClick={handleFillGaps} disabled={filling} className="rounded-lg bg-primary-100 px-4 py-2 text-sm font-semibold text-primary-900 hover:bg-primary-200 disabled:opacity-50">{filling ? "Filling Gaps..." : "Fill Gaps"}</button>
          <Link href="/dashboard/content/create" className="rounded-lg bg-primary-700 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-900">Create post</Link>
        </div>
      </header>

      <nav className="flex flex-wrap items-center gap-3" aria-label="Calendar period">
        <div className="flex rounded-lg border border-ink/10 bg-surface-raised p-1">
          <button type="button" aria-label={`Previous ${periodNoun}`} disabled={periodDisabled} aria-describedby={periodDisabled ? "calendar-period-reason" : undefined} onClick={() => goToAnchor(shiftAnchor(view, referenceDate, -1))} className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"><span aria-hidden="true">‹</span> Prev</button>
          <button type="button" aria-label={dateParam === null ? `Today (showing current ${periodNoun})` : "Today"} disabled={periodDisabled || dateParam === null} aria-describedby={periodDisabled ? "calendar-period-reason" : undefined} onClick={() => goToAnchor(null)} className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50">Today</button>
          <button type="button" aria-label={`Next ${periodNoun}`} disabled={periodDisabled} aria-describedby={periodDisabled ? "calendar-period-reason" : undefined} onClick={() => goToAnchor(shiftAnchor(view, referenceDate, 1))} className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:text-ink disabled:cursor-not-allowed disabled:opacity-50">Next <span aria-hidden="true">›</span></button>
        </div>
        <p aria-live="polite" data-testid="calendar-range" data-anchor={formatDateParam(referenceDate)} className="text-sm font-semibold text-ink">{currentRange ?? ""}</p>
        {periodDisabled && <p id="calendar-period-reason" className="text-sm text-ink-muted">List view shows every post, so there is no period to move through.</p>}
      </nav>

      {fillError && <p role="alert" className="rounded-lg border border-error/25 bg-error/10 p-3 text-sm text-error">{fillError} <Link href="/dashboard/content" className="underline">Open content list</Link></p>}

      {posts.length === 0 && (
        <section className="card-surface px-6 py-16 text-center"><div aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-700">＋</div><h2 className="mt-5 font-display text-xl font-semibold text-ink">No content yet</h2><p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">Create your first provider-backed draft. Failed jobs will appear as failures rather than sample content.</p><Link href="/dashboard/content/create" className="mt-6 inline-flex rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-900">Create first post</Link></section>
      )}

      {posts.length > 0 && view === "month" && (
        <section className="card-surface overflow-x-auto" aria-label={`${currentRange} calendar`} data-month={formatDateParam(referenceDate).slice(0, 7)}>
          <div className="min-w-[760px]">
            <div className="border-b border-ink/10 px-5 py-4"><h2 className="font-display text-lg font-semibold text-ink">{currentRange}</h2></div>
            <div className="grid grid-cols-7 border-b border-ink/10 bg-surface text-xs font-semibold text-ink-muted">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day} className="px-3 py-2 text-center">{day}</div>)}</div>
            <div className="grid grid-cols-7 gap-px bg-ink/10">
              {monthCells.map((date, index) => {
                if (!date) return <div key={`blank-${index}`} className="min-h-28 bg-surface opacity-60" />;
                const dayPosts = scheduledOn(posts, date);
                return <div key={date.toISOString()} className="min-h-32 bg-surface-raised p-2.5"><time dateTime={dateKey(date)} className="text-xs font-semibold text-ink-muted">{date.getDate()}</time><div className="mt-2 space-y-1.5">{dayPosts.map((post) => <PostChip key={post.id} post={post} />)}</div></div>;
              })}
            </div>
          </div>
        </section>
      )}

      {posts.length > 0 && view === "week" && (
        <section className="card-surface overflow-x-auto" aria-label={dateParam === null ? "Current week calendar" : `Week of ${formatDateParam(weekDates[0])} calendar`} data-week-start={formatDateParam(weekDates[0])}>
          <div className="border-b border-ink/10 px-5 py-4"><h2 className="font-display text-lg font-semibold text-ink">{currentRange}</h2></div>
          <div className="grid min-w-[760px] grid-cols-7 gap-px bg-ink/10">
            {weekDates.map((date) => <div key={date.toISOString()} className="min-h-64 bg-surface-raised p-3"><div className="border-b border-ink/10 pb-3 text-center"><p className="text-xs font-medium text-ink-muted">{date.toLocaleDateString(undefined, { weekday: "short" })}</p><time dateTime={dateKey(date)} className="mt-1 block font-display text-xl font-semibold text-ink">{date.getDate()}</time></div><div className="mt-3 space-y-2">{scheduledOn(posts, date).map((post) => <PostChip key={post.id} post={post} />)}</div></div>)}
          </div>
        </section>
      )}

      {posts.length > 0 && view === "list" && (
        <section className="card-surface overflow-x-auto" aria-label="Content list">
          <table className="min-w-[820px] w-full text-left text-sm">
            <thead className="border-b border-ink/10 bg-surface text-xs font-semibold text-ink-muted"><tr><th className="px-5 py-3">Status</th><th className="px-5 py-3">Schedule</th><th className="px-5 py-3">Content</th><th className="px-5 py-3">Platform</th><th className="px-5 py-3">Output</th></tr></thead>
            <tbody className="divide-y divide-ink/10 bg-surface-raised">
              {sortedPosts.map((post) => {
                const variant = preferredVariant(post);
                return <CalendarRow key={post.id} post={post} variant={variant} onReload={loadPosts} />;
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

function CalendarRow({ post, variant, onReload }: { post: Post; variant?: any; onReload: () => void }) {
  const [scheduleTime, setScheduleTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  const handleAction = async (action: 'schedule' | 'cancel') => {
    if (!variant) return;
    setError(null);
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        body: JSON.stringify({ action, postVariantId: variant.id, scheduledAt: scheduleTime ? new Date(scheduleTime).toISOString() : undefined })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      onReload();
    } catch(err: any) {
      setError(err.message);
    }
  };

  const imageMedia = post.media.find(m => m.type === "image");

  return (
    <tr className="align-top hover:bg-primary-50">
      <td className="px-5 py-4"><StatusBadge status={post.status} /></td>
      <td className="whitespace-nowrap px-5 py-4 text-ink-muted">
        {post.scheduledAt ? formatDateTime(post.scheduledAt) : "Not scheduled"}
        <div className="mt-3">
          {post.status === "REVIEW" && (
            <div className="flex flex-col gap-2">
              <input type="datetime-local" value={scheduleTime} onChange={e => setScheduleTime(e.target.value)} className="border border-ink/20 rounded p-1 text-xs text-ink" />
              <button onClick={() => handleAction('schedule')} disabled={!scheduleTime} className="text-xs w-full bg-primary-600 text-white rounded py-1 disabled:opacity-50">Schedule</button>
            </div>
          )}
          {post.status === "SCHEDULED" && (
            <button onClick={() => handleAction('cancel')} className="text-xs text-error underline mt-1">Cancel</button>
          )}
          {error && <p className="text-xs text-error mt-1 max-w-[150px] whitespace-normal">{error}</p>}
        </div>
      </td>
      <td className="max-w-md px-5 py-4">
        <p className="font-medium text-ink">{post.contentType.replaceAll("_", " ").toLowerCase()}</p>
        <p className="mt-1 line-clamp-2 text-ink-muted">{variant?.caption || "No output recorded"}</p>
        {imageMedia && (
          imageMedia.url.startsWith("http") ? (
            <img src={imageMedia.url} alt="Generated" className="mt-2 h-20 w-32 object-cover rounded border border-ink/10" />
          ) : (
            <div className="mt-2 h-20 w-32 rounded border border-ink/10 bg-ink/5 flex items-center justify-center text-ink-muted text-xs">Media</div>
          )
        )}
      </td>
      <td className="px-5 py-4 text-ink-muted">{variant?.platform ?? "—"}</td>
      <td className="px-5 py-4 text-ink-muted">{post.variants.length} copy · {post.media.length} media</td>
    </tr>
  );
}

function PostChip({ post }: { post: Post }) {
  const variant = preferredVariant(post);
  return <div className={`rounded-md border px-2 py-1.5 text-xs ${statusClasses(post.status)}`}><p className="truncate font-semibold">{variant?.caption || post.contentType.replaceAll("_", " ")}</p><p className="mt-0.5 flex justify-between gap-2 opacity-75"><span>{variant?.platform ?? "Media"}</span><span>{post.scheduledAt ? new Date(post.scheduledAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span></p></div>;
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClasses(status)}`}>{status.replaceAll("_", " ")}</span>;
}

function statusClasses(status: string) {
  if (status === "PUBLISHED" || status === "APPROVED" || status === "SCHEDULED") return "border-success/25 bg-success/10 text-success";
  if (status === "FAILED" || status === "REJECTED") return "border-error/25 bg-error/10 text-error";
  if (status === "REVIEW" || status === "GENERATING" || status === "PUBLISHING") return "border-warning/25 bg-warning/10 text-warning";
  return "border-ink/15 bg-ink/5 text-ink-muted";
}

function preferredVariant(post: Post) {
  return post.variants.find((variant) => variant.isSelected) ?? post.variants[0];
}
function scheduledOn(posts: Post[], date: Date) {
  const key = dateKey(date);
  return posts.filter((post) => post.scheduledAt && dateKey(new Date(post.scheduledAt)) === key);
}
function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function buildMonthCells(reference: Date): Array<Date | null> {
  const first = new Date(reference.getFullYear(), reference.getMonth(), 1);
  const lastDay = new Date(reference.getFullYear(), reference.getMonth() + 1, 0).getDate();
  const cells: Array<Date | null> = Array.from({ length: first.getDay() }, () => null);
  for (let day = 1; day <= lastDay; day += 1) cells.push(new Date(reference.getFullYear(), reference.getMonth(), day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
function buildWeek(reference: Date) {
  const start = startOfWeek(reference);
  return Array.from({ length: 7 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
}
function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function postTime(post: Post) {
  return new Date(post.scheduledAt ?? post.createdAt).getTime();
}
function apiMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "error" in data && typeof data.error === "string") return data.error;
  return fallback;
}
