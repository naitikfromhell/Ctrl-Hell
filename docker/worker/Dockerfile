FROM node:22-bookworm-slim
WORKDIR /app

# Install only Docker CLI client for spawning isolated sibling sandbox containers.
# In production multi-node deployments, point DOCKER_HOST to a dedicated isolated
# Docker/rootless judge VM rather than sharing the web server host.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    gnupg \
    openssl \
  && install -m 0755 -d /etc/apt/keyrings \
  && curl -fsSL https://download.docker.com/linux/debian/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg \
  && chmod a+r /etc/apt/keyrings/docker.gpg \
  && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/debian bookworm stable" > /etc/apt/sources.list.d/docker.list \
  && apt-get update \
  && apt-get install -y --no-install-recommends docker-ce-cli \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json ./
COPY src ./src
COPY worker ./worker
COPY docker/judge/seccomp-judge.json ./docker/judge/seccomp-judge.json

CMD ["npm", "run", "worker"]
