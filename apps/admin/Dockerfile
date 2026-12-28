FROM node:20-slim AS deps
RUN apt-get update -y && apt-get install -y openssl
WORKDIR /repo
COPY package.json package-lock.json* ./
COPY apps/admin/package.json apps/admin/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/core/package.json packages/core/package.json
RUN npm install --legacy-peer-deps

FROM node:20-slim AS builder
RUN apt-get update -y && apt-get install -y openssl
WORKDIR /repo
COPY . .
RUN npm install --legacy-peer-deps
RUN npm run db:generate
RUN npm run build:admin

FROM node:20-slim AS runner
RUN apt-get update -y && apt-get install -y openssl
WORKDIR /repo
ENV NODE_ENV=production
COPY --from=builder /repo/apps/admin/.next/standalone ./
COPY --from=builder /repo/apps/admin/.next/static ./apps/admin/.next/static
COPY --from=builder /repo/apps/admin/public ./apps/admin/public
EXPOSE 4000
CMD ["node", "apps/admin/server.js"]
