/**
 * Shared harness for the authenticated end-to-end verification scripts.
 *
 * Everything here drives the REAL running applications over HTTP with a real
 * cookie jar. Nothing is stubbed: there is no in-process Next handler, no mock
 * session minting, and no direct Prisma write used to fake an authenticated
 * state. A test that needs a session performs an actual POST /api/auth/login.
 *
 * Results accumulate into .e2e-results/<phase>.json so the report generator can
 * assemble evidence without re-running anything.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const WEB = process.env.E2E_WEB_ORIGIN ?? "http://localhost:3000";
export const ADMIN = process.env.E2E_ADMIN_ORIGIN ?? "http://localhost:4000";

export const RESULTS_DIR = join(process.cwd(), ".e2e-results");

// ---------------------------------------------------------------- http ----

export interface Res {
  status: number;
  ok: boolean;
  text: string;
  json: unknown;
  headers: Headers;
  ms: number;
}

/** A minimal cookie jar. Enough for httpOnly session cookies on one origin. */
export class Client {
  readonly jar = new Map<string, string>();

  constructor(readonly base: string, readonly label = "anon") {}

  cookieHeader(): string {
    return [...this.jar.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
  }

  private absorb(res: Response) {
    const raw =
      typeof (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie === "function"
        ? (res.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
        : (res.headers.get("set-cookie") ? [res.headers.get("set-cookie") as string] : []);
    for (const line of raw) {
      const [pair] = line.split(";");
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      // maxAge=0 / empty value means the server cleared it.
      if (value === "" || /max-age=0/i.test(line)) this.jar.delete(name);
      else this.jar.set(name, value);
    }
  }

  async req(
    method: string,
    path: string,
    opts: { body?: unknown; headers?: Record<string, string>; raw?: string; redirect?: RequestRedirect } = {}
  ): Promise<Res> {
    const headers: Record<string, string> = { ...(opts.headers ?? {}) };
    const cookie = this.cookieHeader();
    if (cookie) headers.cookie = cookie;
    let body: string | undefined;
    if (opts.raw !== undefined) {
      body = opts.raw;
    } else if (opts.body !== undefined) {
      body = JSON.stringify(opts.body);
      headers["content-type"] = "application/json";
    }

    const started = performance.now();
    const res = await fetch(new URL(path, this.base), {
      method,
      headers,
      body,
      redirect: opts.redirect ?? "manual",
    });
    const text = await res.text();
    const ms = performance.now() - started;
    this.absorb(res);

    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, ok: res.ok, text, json, headers: res.headers, ms };
  }

  get(p: string, o?: Parameters<Client["req"]>[2]) {
    return this.req("GET", p, o);
  }
  post(p: string, body?: unknown, o?: Parameters<Client["req"]>[2]) {
    return this.req("POST", p, { ...o, body });
  }
  patch(p: string, body?: unknown, o?: Parameters<Client["req"]>[2]) {
    return this.req("PATCH", p, { ...o, body });
  }
  put(p: string, body?: unknown, o?: Parameters<Client["req"]>[2]) {
    return this.req("PUT", p, { ...o, body });
  }
  del(p: string, body?: unknown, o?: Parameters<Client["req"]>[2]) {
    return this.req("DELETE", p, { ...o, body });
  }
}

// ------------------------------------------------------------ recording ----

export type Status = "PASS" | "FAIL" | "BLOCKED" | "INFO";

export interface Check {
  phase: string;
  name: string;
  status: Status;
  expected: string;
  actual: string;
  evidence?: string;
}

const checks: Check[] = [];
let currentPhase = "unknown";

export function phase(name: string) {
  currentPhase = name;
  console.log(`\n=== ${name} ===`);
}

export function record(name: string, status: Status, expected: string, actual: string, evidence?: string) {
  checks.push({ phase: currentPhase, name, status, expected, actual, evidence });
  const icon = status === "PASS" ? "PASS" : status === "FAIL" ? "FAIL" : status === "BLOCKED" ? "BLOCKED" : "INFO";
  console.log(`  [${icon}] ${name}\n         expected: ${expected}\n         actual:   ${actual}`);
}

/** Assert an exact HTTP status. */
export function expectStatus(name: string, res: Res, expected: number | number[], note?: string) {
  const list = Array.isArray(expected) ? expected : [expected];
  const pass = list.includes(res.status);
  record(
    name,
    pass ? "PASS" : "FAIL",
    `HTTP ${list.join(" or ")}`,
    `HTTP ${res.status}`,
    note ?? truncate(res.text)
  );
  return pass;
}

export function expectTrue(name: string, pass: boolean, expected: string, actual: string) {
  record(name, pass ? "PASS" : "FAIL", expected, actual);
  return pass;
}

export function info(name: string, actual: string) {
  record(name, "INFO", "observation", actual);
}

export function blocked(name: string, reason: string) {
  record(name, "BLOCKED", "verification requires a prerequisite", reason);
}

export function truncate(s: string, n = 300) {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > n ? `${one.slice(0, n)}...` : one;
}

export function summary(phaseFile: string): number {
  const pass = checks.filter((c) => c.status === "PASS").length;
  const fail = checks.filter((c) => c.status === "FAIL").length;
  const blk = checks.filter((c) => c.status === "BLOCKED").length;
  const inf = checks.filter((c) => c.status === "INFO").length;

  mkdirSync(RESULTS_DIR, { recursive: true });
  writeFileSync(
    join(RESULTS_DIR, `${phaseFile}.json`),
    JSON.stringify({ generatedAt: new Date().toISOString(), checks }, null, 2)
  );

  console.log(`\n--- ${phaseFile}: ${pass} pass, ${fail} fail, ${blk} blocked, ${inf} info ---`);
  if (fail > 0) {
    console.log("FAILED CHECKS:");
    for (const c of checks.filter((x) => x.status === "FAIL")) {
      console.log(`  - ${c.name}: expected ${c.expected}, got ${c.actual}`);
    }
  }
  return fail;
}

// ------------------------------------------------------------- helpers ----

export const CREDS = {
  a: { email: process.env.SEED_DEMO_EMAIL ?? "owner@bellavista.test", password: process.env.SEED_DEMO_PASSWORD! },
  b: { email: "owner@ironcore.test", password: process.env.SEED_DEMO_PASSWORD! },
  admin: { email: process.env.SEED_ADMIN_EMAIL!, password: process.env.SEED_ADMIN_PASSWORD! },
};

export interface Tenant {
  client: Client;
  userId: string;
  workspaceId: string;
  brandId: string;
  workspaceName: string;
}

/** Real login over HTTP, then read identity back from /api/auth/me. */
export async function loginCustomer(label: string, email: string, password: string): Promise<Tenant> {
  const client = new Client(WEB, label);
  const res = await client.post("/api/auth/login", { email, password });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status} ${truncate(res.text)}`);
  if (!client.jar.has("socialapp_session")) throw new Error(`no socialapp_session cookie for ${email}`);

  const me = await client.get("/api/auth/me");
  const body = me.json as {
    user: { id: string; workspaces: { id: string; name: string; brandId: string | null }[] } | null;
  };
  if (!body?.user) throw new Error(`/api/auth/me returned no user for ${email}`);
  const ws = body.user.workspaces[0];
  if (!ws) throw new Error(`no workspace for ${email}`);
  return {
    client,
    userId: body.user.id,
    workspaceId: ws.id,
    brandId: ws.brandId!,
    workspaceName: ws.name,
  };
}

export async function loginAdmin(): Promise<Client> {
  const client = new Client(ADMIN, "admin");
  const res = await client.post("/api/auth/login", CREDS.admin);
  if (res.status !== 200) throw new Error(`admin login failed: ${res.status} ${truncate(res.text)}`);
  if (!client.jar.has("socialapp_admin_session")) throw new Error("no socialapp_admin_session cookie");
  return client;
}

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function requireEnv() {
  for (const k of ["SEED_DEMO_PASSWORD", "SEED_ADMIN_EMAIL", "SEED_ADMIN_PASSWORD"]) {
    if (!process.env[k]) throw new Error(`${k} must be set in .env to run E2E verification`);
  }
}
