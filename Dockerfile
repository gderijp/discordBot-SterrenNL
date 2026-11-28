FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

# Install dependencies first so this layer is cached when only source changes.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund \
 && npm cache clean --force

COPY . .

# Run as the unprivileged user that ships with the Node image.
USER node

ENTRYPOINT ["/app/docker-entrypoint.sh"]
