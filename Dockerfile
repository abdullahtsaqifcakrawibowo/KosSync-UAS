# Tahap 1: build aplikasi Svelte menggunakan Node.js.
FROM node:22-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Tahap 2: jalankan API Bun sekaligus sajikan hasil build Svelte.
FROM oven/bun:1 AS runtime
WORKDIR /app
COPY backend/package.json ./backend/package.json
COPY backend/src ./backend/src
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

ENV NODE_ENV=production
ENV DATA_DIR=/data
EXPOSE 3001

CMD ["bun", "run", "backend/src/index.js"]
