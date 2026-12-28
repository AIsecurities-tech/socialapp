FROM node:20-slim AS deps
RUN apt-get update -y && apt-get install -y openssl
WORKDIR /repo
COPY package.json package-lock.json* ./
COPY apps/web/package.json apps/web/package.json
COPY apps/admin/package.json apps/admin/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/core/package.json packages/core/package.json
RUN npm install --legacy-peer-deps

FROM node:20-slim AS builder
RUN apt-get update -y && apt-get install -y openssl
WORKDIR /repo
COPY . .
RUN npm install --legacy-peer-deps
RUN npm run db:generate
RUN npm run build:web

FROM node:20-slim AS runner
RUN apt-get update -y && apt-get install -y openssl
WORKDIR /repo
ENV NODE_ENV=production
COPY --from=builder /repo/apps/web/.next/standalone ./
COPY --from=builder /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /repo/apps/web/public ./apps/web/public
COPY --from=builder /repo/packages/db/prisma ./packages/db/prisma
COPY --from=builder /repo/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /repo/node_modules/@prisma ./node_modules/@prisma
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
