# Keep this dependency stage identical to apps/server/Dockerfile so BuildKit can
# reuse the workspace install for both images.
FROM node:26-slim AS dependencies
COPY --from=oven/bun:1.4.5 /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app

COPY package.json bun.lock ./
COPY apps/server/package.json ./apps/server/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/auth/package.json ./packages/auth/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/config/package.json ./packages/config/package.json
COPY packages/db/package.json ./packages/db/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY apps/server/.env.schema ./apps/server/.env.schema
COPY apps/web/.env.schema ./apps/web/.env.schema
COPY packages/db/.env.schema ./packages/db/.env.schema
COPY packages/db/prisma.config.ts ./packages/db/prisma.config.ts
COPY packages/db/prisma/schema/ ./packages/db/prisma/schema/
RUN --mount=type=cache,target=/root/.bun/install/cache \
    mkdir -p apps/server/src apps/web/src packages/db/src \
    && bun install --frozen-lockfile

FROM dependencies AS builder
# The web build only needs its own app files and the shared UI/config sources.
# Avoid copying the server, database migrations, docs, and other workspace data.
COPY apps/web/src ./apps/web/src
COPY apps/web/public ./apps/web/public
COPY apps/web/next.config.ts ./apps/web/next.config.ts
COPY apps/web/postcss.config.mjs ./apps/web/postcss.config.mjs
COPY apps/web/tsconfig.json ./apps/web/tsconfig.json
COPY apps/web/bunfig.toml ./apps/web/bunfig.toml
COPY packages/ui/src ./packages/ui/src
COPY packages/contracts/src ./packages/contracts/src
COPY packages/config/tsconfig.base.json ./packages/config/tsconfig.base.json

ARG NEXT_PUBLIC_SERVER_URL=http://localhost:3000
ENV NEXT_PUBLIC_SERVER_URL=${NEXT_PUBLIC_SERVER_URL}
ARG NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS=false
ENV NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS=${NEXT_PUBLIC_ENABLE_DEMO_ACCOUNTS}
ENV NODE_ENV=production
RUN cd apps/web && bun run build && rm -f .next/standalone/.env* .next/standalone/apps/web/.env*

FROM node:26-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/web/.env.schema ./apps/web/.env.schema

ENV HOSTNAME=0.0.0.0
ENV PORT=3001
EXPOSE 3001

WORKDIR /app/apps/web
USER node
CMD ["node", "--import", "varlock/auto-load", "server.js"]
