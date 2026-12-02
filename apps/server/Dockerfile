# Keep this dependency stage identical to apps/web/Dockerfile so BuildKit can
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
COPY . .

ENV NODE_ENV=production
RUN cd apps/server && bun run build

FROM node:26-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# Keep only runtime files: bundled server output, dependencies, env schema,
# and Prisma migrations/config required by the startup command.
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=builder --chown=node:node /app/packages/db/node_modules ./packages/db/node_modules
COPY --from=builder --chown=node:node /app/apps/server/.env.schema ./apps/server/.env.schema
COPY --from=builder --chown=node:node /app/apps/server/dist ./apps/server/dist
COPY --from=builder --chown=node:node /app/packages/db/prisma.config.ts ./packages/db/prisma.config.ts
COPY --from=builder --chown=node:node /app/packages/db/prisma ./packages/db/prisma

EXPOSE 3000

USER node
CMD ["sh", "-c", "cd /app/packages/db && node ./node_modules/prisma/build/index.js migrate deploy && cd /app/apps/server && exec node dist/index.mjs"]
