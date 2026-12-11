# Docker: orden de ejecución

Cómo se levanta la API y la base con Docker. Son tres piezas: `docker-compose.yml` (orquesta), `apps/api/Dockerfile` (construye la imagen) y `apps/api/docker-entrypoint.sh` (lo que corre cada vez que el contenedor arranca).

La app mobile **no** corre en Docker: va con `npx expo start` desde el celular o el simulador.

## Orden completo

```
npm run up  (docker compose up --build)
│
├─ 1. Compose lee .env (raíz) y resuelve ${VARIABLES}
│
├─ 2. Servicio postgres
│     └─ arranca postgres:16 y espera el healthcheck (pg_isready)
│
├─ 3. Servicio api (espera a postgres "healthy")
│     ├─ BUILD (Dockerfile, una sola vez salvo que cambien archivos)
│     │    ├─ base         Node 22 + openssl (lo necesita Prisma)
│     │    ├─ prod-deps   npm ci --omit=dev + descarga el motor de Prisma
│     │    ├─ build       npm ci + prisma generate + compilar a dist/
│     │    └─ runtime     copia dist, prisma/, node_modules de prod, entrypoint
│     │
│     └─ RUN (cada `docker compose up` / reinicio del contenedor)
│          └─ ENTRYPOINT docker-entrypoint.sh
│               ├─ prisma migrate deploy        → aplica migraciones pendientes
│               ├─ seed (solo si NO es prod)    → node dist/prisma/seed.js
│               └─ exec node dist/src/main.js   → levanta la API en el puerto 3000
│
└─ 4. HEALTHCHECK del Dockerfile consulta GET /health cada 15 s
```

## Qué hace cada archivo

### `docker-compose.yml`

Define los dos servicios y cómo se conectan.

- **`postgres`**: imagen `postgres:16`, con usuario, password y base tomados de `.env`. Expone `POSTGRES_HOST_PORT` (5433 por defecto) para no chocar con un Postgres local. Guarda los datos en el volumen `pgdata`. Tiene un `healthcheck` con `pg_isready`.
- **`api`**:
  - `build`: usa la raíz del monorepo como contexto (`context: .`) y el Dockerfile `apps/api/Dockerfile`.
  - `env_file: .env`: carga todas las variables del `.env`, incluido `DATABASE_URL`.
  - `depends_on … service_healthy`: no arranca hasta que Postgres responde.
  - `ports`: publica `API_PORT` (3000) en tu máquina.
  - `volumes: uploads`: guarda los adjuntos fuera del contenedor, así sobreviven a un rebuild.
- Los volúmenes `pgdata` y `uploads` son nombrados: los administra Docker.

### `apps/api/Dockerfile`

Multi-stage. Cada stage hereda de `base` y el runtime final solo toma lo necesario.

| Stage       | Qué hace                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `base`      | Imagen `node:22-bookworm-slim` + `openssl` y `ca-certificates`. Prisma elige su motor según openssl.                           |
| `prod-deps` | Instala solo dependencias de producción y ejecuta `prisma --version` para bajar el motor **durante el build**, no al arrancar. |
| `build`     | Instala todas las dependencias, corre `prisma generate` y `npm run build` (genera `dist/`).                                    |
| `runtime`   | Copia `node_modules` de prod, `dist/`, `prisma/` (migraciones y seed) y el entrypoint. Corre como usuario `node` (no root).    |

Detalles que conviene saber:

- `ATTACHMENTS_DIR` se crea con dueño `node` antes de declarar el `VOLUME`, así un volumen nuevo puede escribir.
- `ENTRYPOINT` es el script; no hay `CMD`, así que compose no pasa argumentos.
- El `HEALTHCHECK` llama a `/health` dentro del contenedor.
- `.dockerignore` excluye `node_modules`, `dist`, `.env`, `docs` y `*.md`: no se mete nada de eso en el contexto de build.

### `apps/api/docker-entrypoint.sh`

Es lo primero que corre dentro del contenedor, en cada arranque:

1. **`prisma migrate deploy`**: aplica las migraciones que falten en la base. No crea migraciones nuevas, solo aplica las existentes.
2. **Seed**, según el entorno:
   - `NODE_ENV=production` → nunca corre (ni con `RUN_SEED=true`).
   - `NODE_ENV=development` o `RUN_SEED=true` → corre `node dist/prisma/seed.js`.
   - Si no, se omite.
3. **`exec node dist/src/main.js`**: reemplaza el proceso del shell por Node. Así Node recibe las señales de Docker (por ejemplo, al hacer `docker compose down`) y se apaga limpio.

`set -e` hace que cualquier error (por ejemplo, una migración que falla) corte el arranque antes de levantar la API.

## Dónde tocar cada cosa

| Quiero…                                     | Archivo                                     |
| ------------------------------------------- | ------------------------------------------- |
| Cambiar puertos o credenciales de la base   | `.env` (variables `POSTGRES_*`, `API_PORT`) |
| Agregar una dependencia nativa o de sistema | `apps/api/Dockerfile` (stage `base`)        |
| Cambiar si corre el seed                    | `apps/api/docker-entrypoint.sh`             |
| Agregar un servicio (Redis, etc.)           | `docker-compose.yml`                        |

## Comandos útiles

```bash
npm run up        # build + levantar postgres y api
npm run down      # bajar los contenedores (conserva los volúmenes)
npm run db:up     # solo Postgres (la API corre local con npm run api:dev)
docker compose logs -f api   # ver el output del entrypoint (migraciones, seed, arranque)
```

## Trampa conocida: `DATABASE_URL`

Dentro de la red de compose, la base es el host `postgres`, no `localhost`. Por eso el `DATABASE_URL` de `.env` apunta a `postgres:5432`. Si lo copiás con `localhost:5433` (el puerto publicado para tu máquina), la API dentro del contenedor no encuentra la base.
