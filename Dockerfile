# ============================================================
# BUILD STAGE 1: Client
# ============================================================
FROM node:20-alpine AS client-build

WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ============================================================
# BUILD STAGE 2: Server
# ============================================================
FROM node:20-alpine AS server-build

WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/tsconfig.json ./
COPY server/src/ ./src/
RUN npm run build

# ============================================================
# PRODUCTION STAGE
# ============================================================
FROM node:20-alpine

WORKDIR /app

# Copy built server (maintain same structure as local: server/dist/)
COPY --from=server-build /app/server/dist ./server/dist
COPY --from=server-build /app/server/node_modules ./server/node_modules
COPY --from=server-build /app/server/package.json ./server/package.json

# Copy built client
COPY --from=client-build /app/client/dist ./client/dist

# Create data directory for SQLite
RUN mkdir -p /app/data

# Environment
ENV NODE_ENV=production
ENV PORT=3001
ENV DB_PATH=/app/data/adnd.db

EXPOSE 3001

CMD ["node", "server/dist/index.js"]
