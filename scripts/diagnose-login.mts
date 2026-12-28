/**
 * Reports why a client sign-in does or does not work, and repairs it on request.
 *
 *   npx tsx --env-file-if-exists=.env scripts/diagnose-login.mts
 *   npx tsx --env-file-if-exists=.env scripts/diagnose-login.mts --fix
 *
 * Read-only by default. `--fix` re-hashes the seeded demo and admin passwords
 * from .env so they are guaranteed to match, and clears any forced-reset flag.
 * Password values are never printed.
 */
import { prisma } from "@socialapp/db";
// Direct module path: the package barrel is TypeScript source, and tsx's ESM
// loader cannot resolve named exports through it.
import { hashPassword, verifyPassword } from "@socialapp/core/src/auth/password";

const shouldFix = process.argv.includes("--fix");

const demoEmail = process.env.SEED_DEMO_EMAIL ?? "owner@bellavista.test";
const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "";
const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@socialapp.app";
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "";

function mark(ok: boolean) {
  return ok ? "OK  " : "GAP ";
}

console.log("=== client users ===");
const users = await prisma.user.findMany({
  orderBy: { createdAt: "asc" },
  select: {
    id: true,
    email: true,
    name: true,
    passwordHash: true,
    mustResetPassword: true,
    isDisabled: true,
    identities: { select: { provider: true } },
    memberships: {
      select: {
        role: true,
        workspace: {
          select: {
            name: true,
            isSuspended: true,
            subscription: { select: { status: true, plan: { select: { name: true } } } },
            brands: { select: { id: true } },
          },
        },
      },
    },
  },
});

if (users.length === 0) console.log("GAP  no User rows at all - run npm run db:seed");

for (const user of users) {
  const membership = user.memberships[0];
  const workspace = membership?.workspace;
  // requireWorkspaceContext() needs all of these before the dashboard will load.
  const usable =
    Boolean(user.passwordHash || user.identities.length > 0) &&
    !user.isDisabled &&
    Boolean(workspace) &&
    !workspace?.isSuspended &&
    Boolean(workspace?.subscription) &&
    ["ACTIVE", "TRIALING"].includes(workspace?.subscription?.status ?? "") &&
    (workspace?.brands.length ?? 0) > 0;

  console.log(
    `${mark(usable)} ${user.email.padEnd(28)} ` +
      `pw=${user.passwordHash ? "set" : "none"} ` +
      `social=${user.identities.length} ` +
      `disabled=${user.isDisabled} ` +
      `forcedReset=${user.mustResetPassword} ` +
      `ws=${workspace?.name ?? "NONE"} ` +
      `plan=${workspace?.subscription?.plan.name ?? "NONE"}/${workspace?.subscription?.status ?? "-"} ` +
      `brands=${workspace?.brands.length ?? 0}`
  );
}

console.log("\n=== admin users ===");
const admins = await prisma.adminUser.findMany({
  select: { email: true, role: true, isDisabled: true, passwordHash: true },
});
if (admins.length === 0) console.log("GAP  no AdminUser rows - run npm run db:seed");
for (const admin of admins) {
  console.log(`${mark(!admin.isDisabled && Boolean(admin.passwordHash))} ${admin.email.padEnd(28)} role=${admin.role} disabled=${admin.isDisabled}`);
}

console.log("\n=== password verification against .env ===");
async function checkPassword(label: string, email: string, password: string, isAdmin: boolean) {
  if (!password) {
    console.log(`GAP  ${label}: no password in .env to test against`);
    return;
  }
  const record = isAdmin
    ? await prisma.adminUser.findUnique({ where: { email }, select: { passwordHash: true } })
    : await prisma.user.findUnique({ where: { email }, select: { passwordHash: true } });

  if (!record) {
    console.log(`GAP  ${label}: no row for ${email}`);
    return;
  }
  if (!record.passwordHash) {
    console.log(`GAP  ${label}: ${email} has no password hash`);
    return;
  }
  const matches = await verifyPassword(password, record.passwordHash);
  console.log(`${mark(matches)} ${label}: ${email} ${matches ? "password matches .env" : "password does NOT match .env"}`);
}

await checkPassword("client", demoEmail, demoPassword, false);
await checkPassword("admin", adminEmail, adminPassword, true);

if (shouldFix) {
  console.log("\n=== repairing ===");

  if (demoPassword) {
    const demo = await prisma.user.findUnique({ where: { email: demoEmail }, select: { id: true } });
    if (demo) {
      await prisma.user.update({
        where: { id: demo.id },
        data: { passwordHash: await hashPassword(demoPassword), mustResetPassword: false, isDisabled: false },
      });
      console.log(`  reset password + cleared forced-reset for ${demoEmail}`);
    } else {
      console.log(`  ${demoEmail} does not exist; run npm run db:seed`);
    }
  }

  if (adminPassword) {
    const admin = await prisma.adminUser.findUnique({ where: { email: adminEmail }, select: { id: true } });
    if (admin) {
      await prisma.adminUser.update({
        where: { id: admin.id },
        data: { passwordHash: await hashPassword(adminPassword), isDisabled: false },
      });
      console.log(`  reset password for ${adminEmail}`);
    } else {
      console.log(`  ${adminEmail} does not exist; run npm run db:seed`);
    }
  }

  console.log("\n  re-run without --fix to confirm.");
}

await prisma.$disconnect();
