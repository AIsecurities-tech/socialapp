/**
 * URL contract for /dashboard/calendar.
 *
 *   ?view=month|week|list   unknown or missing -> month
 *   ?date=YYYY-MM-DD        anchor day; missing or invalid -> today
 *
 * Other query parameters are preserved when the view or anchor changes.
 * "Today" is serialized by removing `date`, so a reload always opens the
 * current period.
 */
export const CALENDAR_VIEWS = ["month", "week", "list"] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export const CALENDAR_PATH = "/dashboard/calendar";

export function parseCalendarView(value: string | null | undefined): CalendarView {
  return value === "week" || value === "list" ? value : "month";
}

/** Local-midnight copy of a date. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Parses a strict YYYY-MM-DD calendar day; returns null for anything else (e.g. 2026-02-30). */
export function parseDateParam(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

export function formatDateParam(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export interface CalendarState {
  view: CalendarView;
  /** Local-midnight anchor day. */
  anchor: Date;
  /** True when no valid `date` param was supplied. */
  isToday: boolean;
}

export function readCalendarState(params: URLSearchParams | { get(name: string): string | null }, today: Date = new Date()): CalendarState {
  const parsed = parseDateParam(params.get("date"));
  return {
    view: parseCalendarView(params.get("view")),
    anchor: parsed ?? startOfDay(today),
    isToday: parsed === null,
  };
}

/** Moves the anchor one period. Month steps land on the 1st to avoid day overflow (Jan 31 -> Feb). List has no period. */
export function shiftAnchor(view: CalendarView, anchor: Date, direction: -1 | 1): Date {
  if (view === "week") return new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + 7 * direction);
  if (view === "month") return new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1);
  return startOfDay(anchor);
}

/** Sunday that starts the week containing `date` (the grid's first column). */
export function startOfWeek(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
}

const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_SHORT = MONTHS_LONG.map((name) => name.slice(0, 3));

/**
 * Visible period for a view, locale-independent so server and client render the same text.
 * Month: "January 2027". Week: "10–16 Jan 2027", "31 Jan – 6 Feb 2027", "28 Dec 2026 – 3 Jan 2027".
 * List has no period: null.
 */
export function rangeLabel(view: CalendarView, anchor: Date): string | null {
  if (view === "month") return `${MONTHS_LONG[anchor.getMonth()]} ${anchor.getFullYear()}`;
  if (view === "list") return null;
  const start = startOfWeek(anchor);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  if (start.getFullYear() !== end.getFullYear()) {
    return `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} – ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
  }
  return `${start.getDate()}–${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
}

/**
 * Builds a calendar href from the current query, applying a patch.
 * `date: null` removes the anchor (today). `view` is always written explicitly.
 */
export function calendarHref(
  current: URLSearchParams | string,
  patch: { view?: CalendarView; date?: Date | null },
): string {
  const params = new URLSearchParams(typeof current === "string" ? current : current.toString());
  params.set("view", patch.view ?? parseCalendarView(params.get("view")));
  if (patch.date === null) params.delete("date");
  else if (patch.date) params.set("date", formatDateParam(patch.date));
  else if (params.has("date") && !parseDateParam(params.get("date"))) params.delete("date");
  return `${CALENDAR_PATH}?${params.toString()}`;
}
