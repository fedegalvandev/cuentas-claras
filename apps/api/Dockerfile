# Contexto de build: la RAÍZ del monorepo (ver docker-compose.yml: context: .)
# Node 22 LTS (coincide con engines y .nvmrc). bookworm-slim no trae openssl: se instala abajo.
ARG NODE_IMAGE=node:22-bookworm-slim

# ---------- base: Node + openssl, compartida por todos los stages ----------
# Prisma elige y descarga su motor de migraciones según la versión de openssl. Si falta en el stage donde se
# hace `npm ci`, no descarga el binario correcto y el CLI intenta bajarlo en runtime (donde no puede escribir).
FROM ${NODE_IMAGE} AS base
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# ---------- deps: dependencias de producción (para copiar al runtime) ----------
FROM base AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
# npm ci valida el lockfile contra TODOS los workspaces, por eso se copia también el package.json de mobile
# (solo ese archivo; no se instala nada de mobile).
COPY apps/mobile/package.json apps/mobile/
# `prisma --version` fuerza la descarga del motor AHORA (como root): si falla, falla el build y no el arranque.
RUN npm ci --omit=dev -w @cuentas-claras/api \
 && npx --no-install prisma --version

# ---------- build: instala todo, genera el cliente de Prisma y compila ----------
FROM base AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci -w @cuentas-claras/api
COPY apps/api apps/api
WORKDIR /app/apps/api
RUN npm run prisma:generate && npm run build

# ---------- runtime: solo lo necesario, sin root ----------
FROM base AS runtime

ENV NODE_ENV=production
# Ruta de los adjuntos (configurable: --build-arg ATTACHMENTS_DIR=... o la variable del mismo nombre en runtime).
ARG ATTACHMENTS_DIR=/app/uploads
ENV ATTACHMENTS_DIR=${ATTACHMENTS_DIR}

WORKDIR /app/apps/api
COPY --from=prod-deps /app/node_modules /app/node_modules
COPY --from=build /app/apps/api/dist ./dist
# Migraciones + config de Prisma: las necesita `prisma migrate deploy` al arrancar.
COPY apps/api/prisma ./prisma
COPY apps/api/prisma.config.ts apps/api/package.json ./
COPY apps/api/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

# El directorio de adjuntos se crea con dueño `node` ANTES de declarar el volumen,
# así un volumen nuevo hereda los permisos y el usuario no-root puede escribir.
# @prisma/engines también pasa a `node`: si el CLI necesitara escribir ahí (cache/motor), no falla por permisos.
RUN chmod +x /usr/local/bin/docker-entrypoint.sh \
 && mkdir -p "${ATTACHMENTS_DIR}" \
 && chown -R node:node "${ATTACHMENTS_DIR}" /app/apps/api /app/node_modules/@prisma/engines
VOLUME ["${ATTACHMENTS_DIR}"]

USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["docker-entrypoint.sh"]
