# Build from the repository root: docker build -f apps/ace-hub/Dockerfile .
FROM node:22-alpine
RUN corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile --filter "@hl-bos/ace-hub..."
RUN mkdir -p /data && chown node:node /data
# The record lives here. Mount a persistent volume, or every redeploy starts empty.
VOLUME /data
USER node
ENV PORT=8080 ACE_DATA_DIR=/data
EXPOSE 8080
HEALTHCHECK CMD wget -qO- http://127.0.0.1:8080/health || exit 1
WORKDIR /app/apps/ace-hub
CMD ["node_modules/.bin/tsx", "src/main.ts"]
