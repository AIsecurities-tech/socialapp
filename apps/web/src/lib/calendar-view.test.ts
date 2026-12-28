import { describe, expect, it } from "vitest";
import { NAV_GROUPS } from "./navigation";
import {
  calendarHref,
  formatDateParam,
  parseCalendarView,
  parseDateParam,
  rangeLabel,
  readCalendarState,
  shiftAnchor,
  startOfWeek,
} from "./calendar-view";

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe("parseCalendarView", () => {
  it("accepts the three implemented views", () => {
    expect(parseCalendarView("month")).toBe("month");
    expect(parseCalendarView("week")).toBe("week");
    expect(parseCalendarView("list")).toBe("list");
  });
  it("falls back to month for missing or unknown values", () => {
    for (const value of [null, undefined, "", "queue", "failed", "Week", "unknown"]) {
      expect(parseCalendarView(value)).toBe("month");
    }
  });
  it("matches every Calendar sidebar destination", () => {
    const items = NAV_GROUPS.find((group) => group.id === "calendar")!.items;
    for (const item of items) {
      const view = new URL(item.href, "http://localhost").searchParams.get("view");
      expect(parseCalendarView(view)).toBe(item.label.toLowerCase());
    }
  });
});

describe("date param", () => {
  it("round-trips a valid day", () => {
    expect(formatDateParam(parseDateParam("2026-12-28")!)).toBe("2026-12-28");
    expect(formatDateParam(day(2027, 1, 5))).toBe("2027-01-05");
  });
  it("rejects malformed and impossible dates", () => {
    for (const value of [null, "", "2026-2-1", "2026-02-30", "2026-13-01", "28-12-2026", "2026-12-28T00:00", "abc"]) {
      expect(parseDateParam(value)).toBeNull();
    }
  });
  it("readCalendarState uses today when date is missing or invalid", () => {
    const today = new Date(2026, 11, 28, 15, 30);
    const fallback = readCalendarState(new URLSearchParams("view=bogus&date=nope"), today);
    expect(fallback.view).toBe("month");
    expect(fallback.isToday).toBe(true);
    expect(formatDateParam(fallback.anchor)).toBe("2026-12-28");
    const explicit = readCalendarState(new URLSearchParams("view=week&date=2027-01-04"), today);
    expect(explicit).toMatchObject({ view: "week", isToday: false });
    expect(formatDateParam(explicit.anchor)).toBe("2027-01-04");
  });
});

describe("shiftAnchor", () => {
  it("moves weeks by seven days across month and year boundaries", () => {
    expect(formatDateParam(shiftAnchor("week", day(2026, 12, 28), 1))).toBe("2027-01-04");
    expect(formatDateParam(shiftAnchor("week", day(2027, 1, 4), -1))).toBe("2026-12-28");
  });
  it("moves months to the 1st without day overflow", () => {
    expect(formatDateParam(shiftAnchor("month", day(2027, 1, 31), 1))).toBe("2027-02-01");
    expect(formatDateParam(shiftAnchor("month", day(2027, 1, 15), -1))).toBe("2026-12-01");
  });
});

describe("period navigation", () => {
  it("rolls months over the year boundary in both directions", () => {
    expect(formatDateParam(shiftAnchor("month", day(2026, 12, 31), 1))).toBe("2027-01-01");
    expect(formatDateParam(shiftAnchor("month", day(2027, 1, 31), -1))).toBe("2026-12-01");
    expect(formatDateParam(shiftAnchor("month", shiftAnchor("month", day(2027, 1, 31), 1), 1))).toBe("2027-03-01");
  });
  it("keeps the anchor in list view", () => {
    expect(formatDateParam(shiftAnchor("list", day(2027, 1, 31), 1))).toBe("2027-01-31");
  });
  it("starts weeks on Sunday", () => {
    expect(formatDateParam(startOfWeek(day(2027, 1, 13)))).toBe("2027-01-10");
    expect(formatDateParam(startOfWeek(day(2027, 1, 10)))).toBe("2027-01-10");
    expect(formatDateParam(startOfWeek(day(2027, 1, 2)))).toBe("2026-12-27");
  });
  it("labels month and week ranges", () => {
    expect(rangeLabel("month", day(2027, 1, 31))).toBe("January 2027");
    expect(rangeLabel("week", day(2027, 1, 13))).toBe("10–16 Jan 2027");
    expect(rangeLabel("week", day(2027, 2, 1))).toBe("31 Jan – 6 Feb 2027");
    expect(rangeLabel("week", day(2027, 1, 1))).toBe("27 Dec 2026 – 2 Jan 2027");
    expect(rangeLabel("list", day(2027, 1, 1))).toBeNull();
  });
  it("Today removes the date while keeping the view", () => {
    expect(calendarHref("view=month&date=2027-03-01", { date: null })).toBe("/dashboard/calendar?view=month");
  });
});

describe("calendarHref", () => {
  it("sets the view and preserves unrelated params", () => {
    expect(calendarHref("view=unknown&filter=mine", { view: "week" })).toBe("/dashboard/calendar?view=week&filter=mine");
  });
  it("writes and removes the anchor date", () => {
    expect(calendarHref("view=week", { date: day(2027, 1, 4) })).toBe("/dashboard/calendar?view=week&date=2027-01-04");
    expect(calendarHref("view=week&date=2027-01-04&filter=mine", { date: null })).toBe("/dashboard/calendar?view=week&filter=mine");
  });
  it("normalizes an unknown view and drops an invalid date", () => {
    expect(calendarHref("view=queue&date=2026-02-30", {})).toBe("/dashboard/calendar?view=month");
  });
});

// Coverage additions for task 1.4. All dates are built with local date-only math
// (new Date(y, m, d)), so results are the same in every time zone, including DST zones.

describe("parseCalendarView edge cases", () => {
  it("is exact: other casing and surrounding whitespace fall back to month", () => {
    for (const value of ["MONTH", "Month", "WEEK", "List", " week", "week ", "\tlist", " list\n", "week,list"]) {
      expect(parseCalendarView(value)).toBe("month");
    }
  });
  it("keeps the first value when a view param repeats", () => {
    expect(readCalendarState(new URLSearchParams("view=list&view=week")).view).toBe("list");
    expect(readCalendarState(new URLSearchParams("view=bogus&view=week")).view).toBe("month");
  });
});

describe("parseDateParam / formatDateParam", () => {
  it("parses valid days to local midnight", () => {
    const parsed = parseDateParam("2027-03-14")!;
    expect([parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), parsed.getHours(), parsed.getMinutes()]).toEqual([2027, 2, 14, 0, 0]);
    expect(formatDateParam(parseDateParam("2027-12-31")!)).toBe("2027-12-31");
    expect(formatDateParam(parseDateParam("2027-01-01")!)).toBe("2027-01-01");
  });
  it("rejects impossible days, months and partial values", () => {
    for (const value of [undefined, "2027-02-30", "2027-04-31", "2027-13-01", "2027-00-10", "2027-01-00", "2027-01-32", "2027-01", "2027", "2027-01-1", "02027-01-01", " 2027-01-01", "2027-01-01 ", "2027/01/01", "abc"]) {
      expect(parseDateParam(value)).toBeNull();
    }
  });
  it("handles leap years", () => {
    expect(formatDateParam(parseDateParam("2028-02-29")!)).toBe("2028-02-29");
    expect(formatDateParam(parseDateParam("2000-02-29")!)).toBe("2000-02-29");
    expect(parseDateParam("2027-02-29")).toBeNull();
    expect(parseDateParam("2100-02-29")).toBeNull();
  });
  it("round-trips format(parse(x)) === x for every day of 2026-2028", () => {
    for (let cursor = day(2026, 1, 1); cursor.getFullYear() <= 2028; cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)) {
      const key = formatDateParam(cursor);
      expect(key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(formatDateParam(parseDateParam(key)!)).toBe(key);
    }
  });
  it("formats a date with a time of day as its calendar day", () => {
    expect(formatDateParam(new Date(2027, 6, 4, 23, 59, 59))).toBe("2027-07-04");
  });
});

describe("readCalendarState combinations", () => {
  const today = new Date(2027, 5, 15, 18, 45);
  const cases: Array<[string, string, string, boolean]> = [
    ["", "month", "2027-06-15", true],
    ["view=week", "week", "2027-06-15", true],
    ["view=list", "list", "2027-06-15", true],
    ["date=2027-02-01", "month", "2027-02-01", false],
    ["view=week&date=2027-02-01", "week", "2027-02-01", false],
    ["view=list&date=2028-02-29", "list", "2028-02-29", false],
    ["view=week&date=2027-02-29", "week", "2027-06-15", true],
    ["view=nope&date=", "month", "2027-06-15", true],
    ["date=2027-02-01&view=week&filter=mine", "week", "2027-02-01", false],
  ];
  it.each(cases)("%s -> %s %s (today=%s)", (query, view, anchor, isToday) => {
    const state = readCalendarState(new URLSearchParams(query), today);
    expect(state.view).toBe(view);
    expect(formatDateParam(state.anchor)).toBe(anchor);
    expect(state.isToday).toBe(isToday);
    expect(state.anchor.getHours()).toBe(0);
  });
  it("accepts any object with get(), like the server page's searchParams adapter", () => {
    const params: Record<string, string> = { view: "week", date: "2027-01-04" };
    const state = readCalendarState({ get: (name) => params[name] ?? null }, today);
    expect(state.view).toBe("week");
    expect(formatDateParam(state.anchor)).toBe("2027-01-04");
  });
});

describe("calendarHref details", () => {
  it("always writes the view explicitly, defaulting to month", () => {
    expect(calendarHref("", {})).toBe("/dashboard/calendar?view=month");
    expect(calendarHref(new URLSearchParams(""), { view: "month" })).toBe("/dashboard/calendar?view=month");
    expect(calendarHref("view=list", {})).toBe("/dashboard/calendar?view=list");
  });
  it("keeps a valid existing date when only the view changes", () => {
    expect(calendarHref("view=month&date=2027-02-01", { view: "week" })).toBe("/dashboard/calendar?view=week&date=2027-02-01");
  });
  it("replaces an existing date", () => {
    expect(calendarHref("view=week&date=2027-02-01", { date: day(2027, 2, 8) })).toBe("/dashboard/calendar?view=week&date=2027-02-08");
  });
  it("URL-encodes preserved params", () => {
    const href = calendarHref("q=a%20b%26c&tag=%23launch", { view: "list" });
    expect(href).toBe("/dashboard/calendar?q=a+b%26c&tag=%23launch&view=list");
    const params = new URL(href, "http://localhost").searchParams;
    expect(params.get("q")).toBe("a b&c");
    expect(params.get("tag")).toBe("#launch");
  });
  it("round-trips with readCalendarState", () => {
    const today = day(2027, 6, 15);
    for (const view of ["month", "week", "list"] as const) {
      for (const date of [day(2027, 1, 31), day(2028, 2, 29), day(2026, 12, 27), null]) {
        const href = calendarHref("filter=mine", { view, date });
        const state = readCalendarState(new URL(href, "http://localhost").searchParams, today);
        expect(state.view).toBe(view);
        expect(state.isToday).toBe(date === null);
        expect(formatDateParam(state.anchor)).toBe(formatDateParam(date ?? today));
      }
    }
  });
});

describe("shiftAnchor and startOfWeek across boundaries", () => {
  it("steps months forward and back through a full year from the 31st", () => {
    let anchor = day(2027, 1, 31);
    const forward: string[] = [];
    for (let i = 0; i < 12; i++) forward.push(formatDateParam((anchor = shiftAnchor("month", anchor, 1))));
    expect(forward).toEqual(["2027-02-01", "2027-03-01", "2027-04-01", "2027-05-01", "2027-06-01", "2027-07-01", "2027-08-01", "2027-09-01", "2027-10-01", "2027-11-01", "2027-12-01", "2028-01-01"]);
    for (let i = 0; i < 12; i++) anchor = shiftAnchor("month", anchor, -1);
    expect(formatDateParam(anchor)).toBe("2027-01-01");
  });
  it("steps weeks across leap day and back", () => {
    expect(formatDateParam(shiftAnchor("week", day(2028, 2, 26), 1))).toBe("2028-03-04");
    expect(formatDateParam(shiftAnchor("week", day(2028, 3, 4), -1))).toBe("2028-02-26");
  });
  it("is DST-independent: weeks spanning US and EU clock changes stay 7 days at midnight", () => {
    for (const start of [day(2027, 3, 10), day(2027, 3, 25), day(2027, 10, 28), day(2027, 11, 4)]) {
      const next = shiftAnchor("week", start, 1);
      expect(next.getHours()).toBe(0);
      expect(formatDateParam(next)).toBe(formatDateParam(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)));
      expect(formatDateParam(shiftAnchor("week", next, -1))).toBe(formatDateParam(start));
    }
  });
  it("52 week steps from a Sunday land on Sundays and return to the start", () => {
    let anchor = day(2026, 12, 27);
    for (let i = 0; i < 52; i++) {
      anchor = shiftAnchor("week", anchor, 1);
      expect(anchor.getDay()).toBe(0);
    }
    expect(formatDateParam(anchor)).toBe("2027-12-26");
    for (let i = 0; i < 52; i++) anchor = shiftAnchor("week", anchor, -1);
    expect(formatDateParam(anchor)).toBe("2026-12-27");
  });
  it("leaves the list anchor unchanged in both directions and drops the time of day", () => {
    const anchor = new Date(2027, 2, 14, 13, 30);
    for (const direction of [-1, 1] as const) {
      const shifted = shiftAnchor("list", anchor, direction);
      expect(formatDateParam(shifted)).toBe("2027-03-14");
      expect(shifted.getHours()).toBe(0);
    }
  });
  it("startOfWeek returns a Sunday at or before the date for every day of 2027", () => {
    for (let cursor = day(2027, 1, 1); cursor.getFullYear() === 2027; cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1)) {
      const start = startOfWeek(cursor);
      expect(start.getDay()).toBe(0);
      // No getHours() check: zones like America/Santiago skip local midnight on DST days (00:00 -> 01:00).
      const diff = Math.round((Date.UTC(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 86_400_000);
      expect(diff).toBe(cursor.getDay());
    }
  });
  it("startOfWeek crosses month and year boundaries", () => {
    expect(formatDateParam(startOfWeek(day(2027, 3, 2)))).toBe("2027-02-28");
    expect(formatDateParam(startOfWeek(day(2028, 3, 1)))).toBe("2028-02-27");
    expect(formatDateParam(startOfWeek(day(2027, 12, 31)))).toBe("2027-12-26");
    expect(formatDateParam(startOfWeek(day(2028, 1, 1)))).toBe("2027-12-26");
  });
});

describe("rangeLabel details", () => {
  it("labels every month by name", () => {
    expect(rangeLabel("month", day(2027, 2, 28))).toBe("February 2027");
    expect(rangeLabel("month", day(2027, 12, 1))).toBe("December 2027");
  });
  it("labels a week inside one month", () => {
    expect(rangeLabel("week", day(2027, 3, 14))).toBe("14–20 Mar 2027");
    expect(rangeLabel("week", day(2027, 3, 20))).toBe("14–20 Mar 2027");
  });
  it("labels a week across months, including leap February", () => {
    expect(rangeLabel("week", day(2028, 3, 1))).toBe("27 Feb – 4 Mar 2028");
    expect(rangeLabel("week", day(2027, 2, 28))).toBe("28 Feb – 6 Mar 2027");
  });
  it("labels a week across years", () => {
    expect(rangeLabel("week", day(2027, 12, 31))).toBe("26 Dec 2027 – 1 Jan 2028");
    expect(rangeLabel("week", day(2028, 1, 1))).toBe("26 Dec 2027 – 1 Jan 2028");
  });
  it("returns null for list regardless of anchor", () => {
    expect(rangeLabel("list", day(2027, 12, 31))).toBeNull();
    expect(rangeLabel("list", day(2028, 2, 29))).toBeNull();
  });
});
