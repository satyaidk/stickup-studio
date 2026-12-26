FROM node:24-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM base
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3-venv fonts-dejavu-core fonts-dejavu-extra ca-certificates libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*
COPY services/image-service/requirements.txt /tmp/requirements.txt
RUN python3 -m venv /opt/studio && /opt/studio/bin/pip install --no-cache-dir -r /tmp/requirements.txt
ENV NODE_ENV=production STUDIO_DATA=/data STUDIO_PYTHON=/opt/studio/bin/python PYTHONDONTWRITEBYTECODE=1
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --chown=node:node package.json next.config.mjs ./
COPY --chown=node:node services/image-service ./services/image-service
RUN install -d -o node -g node /data && chown -R node:node .next/cache
USER node
EXPOSE 3000
CMD ["node","node_modules/next/dist/bin/next","start","-H","0.0.0.0"]
