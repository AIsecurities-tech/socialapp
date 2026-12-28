/**
 * Loads the monorepo-root `.env` into process.env.
 *
 * Both Next.js apps run with their own directory as the working directory, so
 * Next only discovers `apps/<app>/.env`. Without this loader the shared root
 * `.env` (DATABASE_URL, REDIS_URL, auth secrets) is never applied and every
 * database-backed request fails at runtime.
 *
 * Required from each app's next.config.js so there is exactly one env file for
 * the whole repository. Real process environment always wins, which keeps CI
 * and test overrides authoritative.
 */
const fs = require("node:fs");
const path = require("node:path");

function parseValue(raw) {
  const value = raw.trim();
  const quote = value[0];
  if (quote === '"' || quote === "'") {
    const closing = value.indexOf(quote, 1);
    if (closing > 0) return value.slice(1, closing);
    return value.slice(1);
  }
  // Strip an unquoted trailing inline comment (` # ...`).
  const commentAt = value.search(/\s+#/);
  return (commentAt === -1 ? value : value.slice(0, commentAt)).trim();
}

function loadRootEnv(envPath = path.join(__dirname, ".env")) {
  if (!fs.existsSync(envPath)) return { loaded: false, applied: [] };

  const applied = [];
  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const separator = line.indexOf("=");
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim();
    if (!key || Object.prototype.hasOwnProperty.call(process.env, key)) continue;

    process.env[key] = parseValue(line.slice(separator + 1));
    applied.push(key);
  }

  return { loaded: true, applied };
}

module.exports = { loadRootEnv };
