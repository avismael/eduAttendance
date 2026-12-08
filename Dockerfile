# syntax=docker/dockerfile:1

# ---------- dependencias ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

# ---------- desarrollo con recarga automática ----------
FROM deps AS development
ENV NODE_ENV=development NEXT_TELEMETRY_DISABLED=1 CHROMIUM_PATH=/usr/bin/chromium

RUN apk add --no-cache chromium font-liberation

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs \
    && mkdir -p /app/uploads && chown nextjs:nodejs /app /app/uploads
COPY --chown=nextjs:nodejs next.config.mjs postcss.config.mjs tsconfig.json ./

USER nextjs
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]

# ---------- construcción ----------
FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------- ejecución ----------
# Una sola imagen para los dos comandos: `node server.js` (web) y
# `node scripts/migrate.mjs` (migraciones). El standalone ya trae pg.
FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache chromium font-liberation
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    CHROMIUM_PATH=/usr/bin/chromium \
    PORT=3000 \
    # sin esto Next se ata al hostname del contenedor y no escucha en 127.0.0.1
    HOSTNAME=0.0.0.0

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=builder --chown=nextjs:nodejs /app/db ./db

# el volumen de fotos se monta acá; el usuario de la app debe poder escribir
RUN mkdir -p /app/uploads && chown nextjs:nodejs /app/uploads

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
