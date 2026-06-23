# ─────────────────────────────────────────────────────────────
# Taller — imagen de producción (Next.js 16 standalone)
# Multi-stage: deps → builder → runner. Usuario no root, puerto 3000.
# ─────────────────────────────────────────────────────────────

# ── 1) Dependencias ──────────────────────────────────────────
FROM node:24-alpine AS deps
# libc6-compat: compatibilidad con algunos binarios nativos en Alpine
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Solo manifiestos para aprovechar la cache de capas de Docker
COPY package.json package-lock.json* ./
# Instalación reproducible si hay lockfile; fallback a install si no existe
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# ── 2) Build ─────────────────────────────────────────────────
FROM node:24-alpine AS builder
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Telemetría de Next desactivada en build
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Genera .next/standalone (requiere output: "standalone" en next.config.ts)
RUN npm run build

# ── 3) Runner ────────────────────────────────────────────────
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Usuario no root para ejecutar la app
RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Activos públicos
COPY --from=builder /app/public ./public

# Salida standalone (incluye server.js mínimo y node_modules podados)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
# Activos estáticos (no incluidos en standalone por defecto)
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

# Healthcheck simple contra la raíz del sitio
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# server.js es emitido por el build standalone de Next.js
CMD ["node", "server.js"]
