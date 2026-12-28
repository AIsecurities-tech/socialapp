/**
 * Migrates values already stored in the database from the old product name to
 * the new one. Run once, after `scripts/rename-app.ps1` and `npm install`.
 *
 *   npx tsx --env-file-if-exists=.env scripts/rename-app-data.mts
 *
 * Only values that still match the old default are touched, so a deliberately
 * customised site name, tagline, or support address is left alone. Passwords are
 * never read or changed.
 */
import { prisma } from "@socialapp/db";

const OLD_ADMIN_EMAIL = "admin@atelier.app";
const NEW_ADMIN_EMAIL = "admin@socialapp.app";

let changes = 0;

function note(message: string) {
  changes += 1;
  console.log(`  changed: ${message}`);
}

// --- theme identity ----------------------------------------------------------
const theme = await prisma.themeSetting.findUnique({
  where: { id: "active" },
  select: { siteName: true, tagline: true },
});

if (theme) {
  const data: { siteName?: string; tagline?: string } = {};
  if (theme.siteName === "Atelier") data.siteName = "SocialApp";
  if (theme.tagline.includes("Atelier")) data.tagline = theme.tagline.replaceAll("Atelier", "SocialApp");

  if (Object.keys(data).length > 0) {
    await prisma.themeSetting.update({ where: { id: "active" }, data });
    note(`theme ${Object.keys(data).join(", ")}`);
  } else {
    console.log("  theme identity already current or customised — left as is");
  }
} else {
  console.log("  no active theme row yet — the shipped defaults already say SocialApp");
}

// --- administrator email -----------------------------------------------------
// The account is identified by email, so this has to move or the seed would
// create a second administrator next time it runs.
const oldAdmin = await prisma.adminUser.findUnique({ where: { email: OLD_ADMIN_EMAIL }, select: { id: true } });
const newAdmin = await prisma.adminUser.findUnique({ where: { email: NEW_ADMIN_EMAIL }, select: { id: true } });

if (oldAdmin && newAdmin) {
  console.log(`  both ${OLD_ADMIN_EMAIL} and ${NEW_ADMIN_EMAIL} exist — leaving both, resolve manually`);
} else if (oldAdmin) {
  await prisma.adminUser.update({ where: { id: oldAdmin.id }, data: { email: NEW_ADMIN_EMAIL } });
  note(`administrator email ${OLD_ADMIN_EMAIL} -> ${NEW_ADMIN_EMAIL} (password unchanged)`);
} else {
  console.log(`  no administrator at ${OLD_ADMIN_EMAIL} — nothing to move`);
}

// --- system settings ---------------------------------------------------------
const support = await prisma.systemSetting.findUnique({
  where: { key: "platform.support_email" },
  select: { value: true },
});
if (support?.value === "support@atelier.app") {
  await prisma.systemSetting.update({
    where: { key: "platform.support_email" },
    data: { value: "support@socialapp.app" },
  });
  note("platform.support_email");
}

const maintenance = await prisma.systemSetting.findUnique({
  where: { key: "platform.maintenance_message" },
  select: { value: true },
});
if (maintenance?.value.includes("Atelier")) {
  await prisma.systemSetting.update({
    where: { key: "platform.maintenance_message" },
    data: { value: maintenance.value.replaceAll("Atelier", "SocialApp") },
  });
  note("platform.maintenance_message");
}

console.log(`\n${changes === 0 ? "Nothing needed changing." : `${changes} value(s) migrated.`}`);
await prisma.$disconnect();
