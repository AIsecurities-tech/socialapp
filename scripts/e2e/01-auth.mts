/**
 * Phase: authentication lifecycle, customer and admin, positive and negative.
 * Runs against the real servers. No session is ever forged.
 */
import {
  ADMIN,
  CREDS,
  Client,
  WEB,
  expectStatus,
  expectTrue,
  info,
  phase,
  record,
  requireEnv,
  summary,
  truncate,
} from "./lib.mts";

requireEnv();

// ------------------------------------------------------- customer: happy ----
phase("Customer authentication - positive path");

const pub = new Client(WEB, "public");
const landing = await pub.get("/");
expectStatus("public landing reachable without a session", landing, 200);

const loginPage = await pub.get("/login");
expectStatus("customer login page reachable", loginPage, 200);

const c = new Client(WEB, "customerA");
const login = await c.post("/api/auth/login", CREDS.a);
expectStatus("login with valid credentials", login, 200);
expectTrue(
  "login sets httpOnly socialapp_session cookie",
  c.jar.has("socialapp_session"),
  "socialapp_session present in jar",
  `cookies: ${[...c.jar.keys()].join(",") || "(none)"}`
);
{
  const setCookie = login.headers.get("set-cookie") ?? "";
  expectTrue(
    "session cookie is HttpOnly + SameSite=Lax + Path=/",
    /httponly/i.test(setCookie) && /samesite=lax/i.test(setCookie) && /path=\//i.test(setCookie),
    "HttpOnly; SameSite=Lax; Path=/",
    truncate(setCookie.replace(/socialapp_session=[^;]+/, "socialapp_session=<redacted>"))
  );
}

const me = await c.get("/api/auth/me");
expectStatus("authenticated /api/auth/me", me, 200);
const meBody = me.json as {
  user: { id: string; email: string; workspaces: { id: string; name: string; role: string; brandId: string | null }[] } | null;
};
expectTrue(
  "session resolves to the expected user",
  meBody.user?.email === CREDS.a.email,
  CREDS.a.email,
  String(meBody.user?.email)
);
const wsA = meBody.user!.workspaces[0];
expectTrue(
  "workspace resolved server-side with a brand",
  Boolean(wsA?.id && wsA?.brandId),
  "workspaceId + brandId present",
  `workspaceId=${wsA?.id} brandId=${wsA?.brandId} role=${wsA?.role}`
);
info("resolved workspace", `${wsA.name} (${wsA.id}), role=${wsA.role}`);

// Protected page + protected API with the session.
const dash = await c.get("/dashboard");
expectStatus("protected /dashboard served to an authenticated session", dash, 200);
const overview = await c.get("/api/workspace/overview");
expectStatus("protected API /api/workspace/overview with session", overview, 200);

// Refresh: the same cookie must still work on a brand new request.
const refresh = await c.get("/dashboard");
expectStatus("session survives a page refresh", refresh, 200);

// Direct deep-link to a protected route while authenticated.
for (const route of ["/dashboard/content", "/dashboard/calendar", "/dashboard/billing", "/dashboard/settings"]) {
  const r = await c.get(route);
  expectStatus(`deep link ${route} with session`, r, 200);
}

// ------------------------------------------------------- customer: deny -----
phase("Customer authentication - negative paths");

const badPass = new Client(WEB, "badpass");
const wrong = await badPass.post("/api/auth/login", { email: CREDS.a.email, password: "definitely-not-the-password" });
expectStatus("login with invalid password is rejected", wrong, 401);
expectTrue(
  "invalid password sets no session cookie",
  !badPass.jar.has("socialapp_session"),
  "no session cookie",
  `cookies: ${[...badPass.jar.keys()].join(",") || "(none)"}`
);

const unknown = await new Client(WEB).post("/api/auth/login", {
  email: "nobody-here@example.test",
  password: "whatever-123456",
});
expectStatus("login with unknown email is rejected", unknown, 401);
expectTrue(
  "unknown email and wrong password are indistinguishable (no user enumeration)",
  truncate(unknown.text) === truncate(wrong.text),
  "identical error body",
  `unknown=${truncate(unknown.text, 80)} | wrong=${truncate(wrong.text, 80)}`
);

const anon = new Client(WEB, "anon");
const anonApi = await anon.get("/api/workspace/overview");
expectStatus("protected API without a session", anonApi, 401);
expectTrue(
  "unauthenticated API answers JSON with a code, not a redirect",
  (anonApi.json as { code?: string } | null)?.code === "AUTH_REQUIRED",
  'code "AUTH_REQUIRED"',
  truncate(anonApi.text)
);

const anonPage = await anon.get("/dashboard");
expectTrue(
  "protected page without a session redirects to /login",
  anonPage.status === 307 && (anonPage.headers.get("location") ?? "").includes("/login"),
  "307 -> /login?next=...",
  `HTTP ${anonPage.status} location=${anonPage.headers.get("location")}`
);

// Tampered signature must not authenticate.
const forged = new Client(WEB, "forged");
{
  const real = c.jar.get("socialapp_session")!;
  const parts = real.split(".");
  parts[2] = parts[2].split("").reverse().join("");
  forged.jar.set("socialapp_session", parts.join("."));
  const r = await forged.get("/api/workspace/overview");
  expectStatus("tampered session signature is rejected", r, 401);
}
// Token signed with the wrong secret (admin token replayed on the customer app).
{
  const replay = new Client(WEB, "replay");
  const adminClient = new Client(ADMIN, "adminForReplay");
  const al = await adminClient.post("/api/auth/login", CREDS.admin);
  if (al.status === 200) {
    replay.jar.set("socialapp_session", adminClient.jar.get("socialapp_admin_session")!);
    const r = await replay.get("/api/workspace/overview");
    expectStatus("admin token replayed as a customer session is rejected", r, 401);
  } else {
    record("admin token replay test", "BLOCKED", "admin login", `admin login returned ${al.status}`);
  }
}

// -------------------------------------------------------------- logout ------
phase("Customer logout");

const logout = await c.post("/api/auth/logout");
expectStatus("logout succeeds", logout, 200);
expectTrue(
  "logout clears the session cookie from the jar",
  !c.jar.has("socialapp_session"),
  "no session cookie",
  `cookies: ${[...c.jar.keys()].join(",") || "(none)"}`
);
const afterLogoutApi = await c.get("/api/workspace/overview");
expectStatus("protected API after logout", afterLogoutApi, 401);
const afterLogoutPage = await c.get("/dashboard");
expectTrue(
  "protected page after logout redirects to /login",
  afterLogoutPage.status === 307,
  "307 -> /login",
  `HTTP ${afterLogoutPage.status} location=${afterLogoutPage.headers.get("location")}`
);

// --------------------------------------------------------------- admin ------
phase("Admin authentication");

const adminAnon = new Client(ADMIN, "adminAnon");
const adminHealth = await adminAnon.get("/api/health");
expectStatus("admin health probe is unauthenticated by design", adminHealth, 200);

const adminApiAnon = await adminAnon.get("/api/users");
expectStatus("admin API without a session", adminApiAnon, 401);

const adminPageAnon = await adminAnon.get("/dashboard");
expectTrue(
  "admin page without a session redirects to /login",
  adminPageAnon.status === 307 && (adminPageAnon.headers.get("location") ?? "").includes("/login"),
  "307 -> /login",
  `HTTP ${adminPageAnon.status} location=${adminPageAnon.headers.get("location")}`
);

const adminBad = await new Client(ADMIN).post("/api/auth/login", {
  email: CREDS.admin.email,
  password: "wrong-admin-password",
});
expectStatus("admin login with invalid password is rejected", adminBad, 401);

// A customer credential must not authenticate against the admin app.
const crossLogin = await new Client(ADMIN).post("/api/auth/login", CREDS.a);
expectStatus("customer credentials rejected by admin login", crossLogin, 401);

const admin = new Client(ADMIN, "admin");
const adminLogin = await admin.post("/api/auth/login", CREDS.admin);
expectStatus("admin login with valid credentials", adminLogin, 200);
expectTrue(
  "admin login sets socialapp_admin_session (distinct cookie name)",
  admin.jar.has("socialapp_admin_session") && !admin.jar.has("socialapp_session"),
  "socialapp_admin_session only",
  `cookies: ${[...admin.jar.keys()].join(",")}`
);

const adminMe = await admin.get("/api/auth/me");
expectStatus("admin /api/auth/me", adminMe, 200);
const adminUsers = await admin.get("/api/users");
expectStatus("admin API with admin session", adminUsers, 200);
const adminDash = await admin.get("/dashboard");
expectStatus("admin dashboard page with admin session", adminDash, 200);

// Customer session presented to the admin app must be forbidden, not elevated.
{
  const c2 = new Client(WEB, "customerForCross");
  await c2.post("/api/auth/login", CREDS.a);
  const cross = new Client(ADMIN, "customerCookieOnAdmin");
  cross.jar.set("socialapp_session", c2.jar.get("socialapp_session")!);
  const r = await cross.get("/api/users");
  expectStatus("customer session on an admin API is refused", r, [401, 403]);
  expectTrue(
    "customer session is not elevated to admin",
    r.status === 403 || r.status === 401,
    "401 or 403, never 200",
    `HTTP ${r.status} ${truncate(r.text, 120)}`
  );

  // And the reverse: an admin cookie must not grant the customer app anything.
  const adminOnWeb = new Client(WEB, "adminCookieOnWeb");
  adminOnWeb.jar.set("socialapp_admin_session", admin.jar.get("socialapp_admin_session")!);
  const r2 = await adminOnWeb.get("/api/workspace/overview");
  expectStatus("admin cookie grants no customer access", r2, 401);
}

const adminLogout = await admin.post("/api/auth/logout");
expectStatus("admin logout succeeds", adminLogout, 200);
const adminAfter = await admin.get("/api/users");
expectStatus("admin API after logout", adminAfter, 401);
const adminPageAfter = await admin.get("/dashboard");
expectTrue(
  "admin page after logout redirects to /login",
  adminPageAfter.status === 307,
  "307 -> /login",
  `HTTP ${adminPageAfter.status}`
);

process.exit(summary("01-auth") > 0 ? 1 : 0);
