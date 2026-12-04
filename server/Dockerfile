# PSDP Pulse login server. Build from the repository root:  docker compose -f server/docker-compose.yml up -d --build

# 1. Install dependencies (build tools included in case the SQLite module has to be compiled).
FROM node:22-bookworm-slim AS deps
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# 2. Runtime image: the server, its dependencies and the dashboard, nothing else.
FROM node:22-bookworm-slim
ENV NODE_ENV=production PORT=3000 DATA_DIR=/data DASHBOARD_DIR=/app/dashboard
WORKDIR /app/server
COPY --from=deps /app/server/node_modules ./node_modules
COPY server/package.json ./
COPY server/bin ./bin
COPY server/src ./src
COPY server/public ./public
COPY dashboard /app/dashboard
RUN rm -rf /app/dashboard/pagegen /app/dashboard/bundle-data.py /app/dashboard/local-preview.html \
 && mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "bin/server.js"]
