# Professional Revenue Center — production image (Node SSR, standalone).
# Build context = REPOSITORY ROOT (it is a pnpm workspace). When PRC is extracted into its
# own repository, only the COPY paths change. No database credentials are baked in:
# PRC_DATABASE_URL is a runtime variable. No git, pnpm or shell tooling at runtime.
FROM node:22-bookworm-slim AS builder
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH NODE_ENV=production
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @hl-bos/professional-revenue-center build

FROM node:22-bookworm-slim AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN groupadd -r app && useradd -r -g app app
COPY --from=builder /repo/apps/professional-revenue-center/.next/standalone ./
COPY --from=builder /repo/apps/professional-revenue-center/.next/static ./apps/professional-revenue-center/.next/static
COPY --from=builder /repo/apps/professional-revenue-center/public ./apps/professional-revenue-center/public
USER app
EXPOSE 4700
ENV PORT=4700 HOSTNAME=0.0.0.0
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4700/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "apps/professional-revenue-center/server.js"]
