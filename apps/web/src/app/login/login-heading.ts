import { safeDashboardDestination } from "@/lib/login-destination";

const LOGIN_HEADINGS: ReadonlyArray<readonly [prefix: string, heading: string]> = [
  ["/dashboard/content/create", "Sign in to write captions"],
  ["/dashboard/content/creative", "Sign in to create images"],
  ["/dashboard/calendar", "Sign in to open your calendar"],
];

export const DEFAULT_LOGIN_HEADING = "Sign in";

/** Heading for the login page, describing where the visitor lands after signing in. */
export function loginHeadingFor(next: string | string[] | null | undefined): string {
  const raw = Array.isArray(next) ? next[0] : next;
  const destination = safeDashboardDestination(raw);
  if (!destination) return DEFAULT_LOGIN_HEADING;
  const path = destination.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  const match = LOGIN_HEADINGS.find(([prefix]) => path === prefix || path.startsWith(prefix + "/"));
  return match?.[1] ?? DEFAULT_LOGIN_HEADING;
}
