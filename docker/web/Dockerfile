FROM node:22-bookworm-slim AS builder
WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY next.config.ts tsconfig.json postcss.config.mjs ./
COPY src ./src
COPY worker ./worker

ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && groupadd --gid 1001 ctrlhell \
  && useradd --uid 1001 --gid ctrlhell --shell /usr/sbin/nologin ctrlhell \
  && rm -rf /var/lib/apt/lists/*

COPY --from=builder --chown=ctrlhell:ctrlhell /app/node_modules ./node_modules
COPY --from=builder --chown=ctrlhell:ctrlhell /app/package.json ./package.json
COPY --from=builder --chown=ctrlhell:ctrlhell /app/.next ./.next
COPY --from=builder --chown=ctrlhell:ctrlhell /app/prisma ./prisma
COPY --from=builder --chown=ctrlhell:ctrlhell /app/next.config.ts ./next.config.ts

# Note: No Docker CLI and no Docker socket are present in the web runtime image.
USER ctrlhell
EXPOSE 3000

CMD ["npm", "run", "start"]
