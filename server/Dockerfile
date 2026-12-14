# OpenClip share server — self-hostable clip links
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npx tsc -p tsconfig.json

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3847 \
    HOST=0.0.0.0 \
    STORAGE_BACKEND=local \
    LOCAL_STORAGE_PATH=/data/clips \
    METADATA_PATH=/data/metadata
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
RUN mkdir -p /data/clips /data/metadata && chown -R node:node /data /app
USER node
VOLUME ["/data"]
EXPOSE 3847
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3847/health || exit 1
CMD ["node", "dist/index.js"]
