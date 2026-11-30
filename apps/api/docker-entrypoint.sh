#!/bin/sh
# Arranque del contenedor: migraciones -> (seed opcional) -> API.
set -e

echo "[entrypoint] Aplicando migraciones (prisma migrate deploy)..."
npx --no-install prisma migrate deploy

# El seed NUNCA corre en producción, ni siquiera con RUN_SEED=true.
if [ "$NODE_ENV" = "production" ]; then
  echo "[entrypoint] NODE_ENV=production: seed omitido."
elif [ "$NODE_ENV" = "development" ] || [ "$RUN_SEED" = "true" ]; then
  echo "[entrypoint] Corriendo seed..."
  node dist/prisma/seed.js
else
  echo "[entrypoint] Seed omitido (usá NODE_ENV=development o RUN_SEED=true)."
fi

echo "[entrypoint] Iniciando API..."
exec node dist/src/main.js
