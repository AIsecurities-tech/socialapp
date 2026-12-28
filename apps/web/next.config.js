const path = require("path");
// Applies the monorepo-root .env before Next reads configuration or serves a
// request. Without this the app cannot see DATABASE_URL/REDIS_URL/auth secrets.
require("../../load-root-env").loadRootEnv();

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  serverExternalPackages: ["@prisma/client", "bullmq"],
  transpilePackages: ["@socialapp/db", "@socialapp/core", "@socialapp/design-system"],
  images: { remotePatterns: [{ protocol: "https", hostname: "**" }] },
};
module.exports = nextConfig;
