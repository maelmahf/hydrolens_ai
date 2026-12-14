ARG BASE_IMAGE=node:22-bookworm-slim@sha256:bb1bfa8eeb0ecbb463fc52f1b689d147b73f53cc57ab6cf0d22eb27504e27070
FROM ${BASE_IMAGE} AS builder
WORKDIR /app/frontend
ENV NEXT_TELEMETRY_DISABLED=1
COPY frontend/package.json frontend/package-lock.json ./
COPY frontend/scripts/copy-map-worker.mjs ./scripts/copy-map-worker.mjs
RUN npm ci
COPY frontend ./
ARG BACKEND_URL=http://backend:8000
ENV BACKEND_URL=${BACKEND_URL}
RUN npm run build && npm prune --omit=dev

FROM ${BASE_IMAGE}
WORKDIR /app/frontend
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=builder --chown=node:node /app/frontend ./
USER node
EXPOSE 3000
# The package start script binds loopback for native development; containers bind all interfaces.
CMD ["node", "node_modules/next/dist/bin/next", "start", "--hostname", "0.0.0.0"]
