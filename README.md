# Cuentas Claras

[![CI](https://github.com/fedegalvandev/cuentas-claras/actions/workflows/ci.yml/badge.svg)](https://github.com/fedegalvandev/cuentas-claras/actions/workflows/ci.yml)

App de gastos compartidos tipo Splitwise, hecha para practicar desarrollo full stack. Monorepo local, sin despliegue a producción.

- **API**: NestJS 12 + Prisma 7 + PostgreSQL 16 (`apps/api`)
- **App**: React Native con Expo 58 y Expo Router (`apps/mobile`)
- **Arquitectura y modelo de datos**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) y [`docs/DATABASE.md`](docs/DATABASE.md)

## Requisitos

| Herramienta    | Versión                                          | Para qué                                               |
| -------------- | ------------------------------------------------ | ------------------------------------------------------ |
| Node.js        | **22 LTS** (`>=22.12`, ver `.nvmrc`)             | API y Expo. Con `nvm use` toma la versión del `.nvmrc` |
| Docker Desktop | reciente                                         | Postgres y la API                                      |
| Expo CLI       | vía `npx expo` (no hace falta instalarla global) | App mobile                                             |
| Android Studio | con un emulador (AVD)                            | Probar en Android                                      |
| Xcode          | con un simulador (solo macOS)                    | Probar en iOS                                          |
| Expo Go        | opcional, en el celular                          | Probar en un celular físico                            |

## Levantar la base y la API

```bash
# 1. Variables de entorno
cp .env.example .env
#    Editá .env: reemplazá CHANGE_ME en POSTGRES_PASSWORD y en DATABASE_URL (deben ser la misma contraseña)
#    y poné un JWT_SECRET de 16+ caracteres (openssl rand -base64 32).

# 2. Base y API en Docker
npm run up          # = docker compose up --build

# 3. En otra terminal, verificá
curl http://localhost:3000/health   # {"status":"ok","database":"up"}
open http://localhost:3000/docs     # Swagger (en Linux: xdg-open)
```

Con `NODE_ENV=development` (el valor por defecto en compose), el contenedor aplica las migraciones y **carga el seed** en cada arranque. El seed es idempotente: si los usuarios de prueba ya existen, no hace nada. Con `NODE_ENV=production` el seed **nunca** corre.

Para bajar todo sin borrar datos: `npm run down`. Para borrar también la base y los adjuntos: `docker compose down -v`.

Postgres se publica en el puerto `5433` del host (no en el 5432, para no chocar con un Postgres local). Si cambiás `POSTGRES_HOST_PORT` en `.env`, usá ese puerto en `DATABASE_URL` cuando corras Prisma o la API fuera de Docker.

## Levantar todo: Docker (API y base) + app mobile

Orden recomendado, cada paso en su propia terminal:

```bash
# Terminal 1: base de datos y API (dejala corriendo)
cp .env.example .env          # solo la primera vez; completá las contraseñas (ver "Levantar la base y la API")
npm run up                    # = docker compose up --build

# Terminal 2: verificá que la API responde antes de seguir
curl http://localhost:3000/health         # {"status":"ok","database":"up"}

# Terminal 2 (misma): configurá la app mobile la primera vez
cd apps/mobile
cp .env.example .env          # elegí la URL según tu entorno (ver abajo)
cd ../..

# Terminal 3: la app mobile
npm run mobile                # = npx expo start
```

En la terminal de Expo: `a` abre Android, `i` abre iOS, o escaneá el QR con Expo Go.

**Antes de abrir la app**, la API tiene que estar arriba (Terminal 1). Si el emulador muestra "No se pudo conectar con la API", casi siempre es porque Docker no está corriendo o `EXPO_PUBLIC_API_URL` no coincide con tu entorno.

**Para bajar todo:** `Ctrl+C` en la terminal de Expo, y `npm run down` para los contenedores (los datos se conservan).

**Si cambiás `EXPO_PUBLIC_API_URL`, reiniciá Expo con caché limpia:** `npx expo start -c`. Expo incrusta las variables `EXPO_PUBLIC_*` al compilar.

### Qué URL usar según dónde corre la app

| Dónde corre la app         | `EXPO_PUBLIC_API_URL`          | Por qué                                                                                |
| -------------------------- | ------------------------------ | -------------------------------------------------------------------------------------- |
| Emulador Android           | `http://10.0.2.2:3000`         | El emulador ve la máquina host en `10.0.2.2`. `localhost` apuntaría al propio emulador |
| Simulador iOS              | `http://localhost:3000`        | El simulador comparte la red de la Mac                                                 |
| Celular físico con Expo Go | `http://IP_DE_TU_MAQUINA:3000` | El celular necesita la IP local de la máquina, en la misma red wifi                    |

Para el celular: obtené la IP con `ipconfig getifaddr en0` (macOS), `ipconfig` (Windows) o `hostname -I` (Linux). Si la app no conecta, el firewall de la máquina puede estar bloqueando el puerto 3000.

Si la app no tiene `apps/mobile/.env`, usa por defecto `10.0.2.2` en Android y `localhost` en iOS.

## Credenciales de prueba y flujo sugerido

Usuarios del seed (password para todos: `Test1234!`):

| Email              | Nombre |
| ------------------ | ------ |
| `test@example.com` | Test   |
| `ana@example.com`  | Ana    |
| `luis@example.com` | Luis   |

El seed crea el grupo **"Cena de viernes"** con 5 gastos en ARS y USD, para ver balances de inmediato.

Flujo sugerido en la app:

1. **Login** con `test@example.com`.
2. **Crear un grupo**: "+ Nuevo grupo", nombre y moneda por defecto.
3. **Invitar por email**: en "Miembros", escribí `ana@example.com`. Como ya existe, queda agregada al instante. Para probar una invitación pendiente, usá un email que no exista (por ejemplo `nueva@example.com`) y registrate después con ese email.
4. **Compartir un link**: en "Miembros", elegí los días de vigencia, "Crear link" y "Compartir link". Para probarlo, con otro usuario tocá "Unirse con link" y pegá el link (o solo el token).
5. **Agregar un gasto con foto**: "+ Agregar gasto", completá descripción y monto, elegí quién pagó, y si dividir entre todos o solo entre algunos. Para la fecha, usá el selector. Para el adjunto, "Cámara" o "Galería" (jpg o png, hasta 5 MB).
6. **Ver el balance**: en la pantalla del grupo, el bloque "Tu estado" muestra un bloque por moneda con el mensaje de tu saldo.

Desde Swagger (`/docs`) también podés probar cada endpoint: en "Authorize" pegá el `accessToken` que devuelve `POST /auth/login`.

## Ver la base de datos con Prisma Studio

Interfaz visual de las tablas (puede ver y editar filas). Con la base de Docker arriba (`npm run up` o `npm run db:up`):

```bash
cd apps/api
DATABASE_URL="postgresql://cuentas:$(grep '^POSTGRES_PASSWORD=' ../../.env | cut -d= -f2-)@localhost:5433/cuentas_claras" npx prisma studio
```

Se abre en `http://localhost:5555`. Usa la base de **desarrollo** (`cuentas_claras`), no la de test. Si la contraseña tiene caracteres como `@ : / # ?`, tiene que ir URL-encoded.

Para cualquier otro cliente (TablePlus, DBeaver, pgAdmin): host `localhost`, puerto `5433`, base `cuentas_claras`, usuario `cuentas`, la contraseña de `POSTGRES_PASSWORD`, SSL deshabilitado.

## Tests

```bash
npm test          # unitarios de la API (30: división, redondeo, balances, adjuntos) y de la app (44: montos, schemas, login)
npm run test:e2e  # e2e de auth, grupos, gastos, balances y adjuntos (13), contra una base de TEST (requiere Node 24.9+)
npm run lint      # ESLint en la API y en la app
npm run typecheck # tsc en la API y en la app
npm run format:check
npm run api:types # regenera los tipos de la app desde el Swagger de la API (ver docs/MOBILE.md)
```

Los e2e usan la base `cuentas_claras_test` (variable `TEST_DATABASE_URL`) y **nunca** la de desarrollo. Para correrlos en local necesitás un Postgres accesible. Con compose:

```bash
npm run db:up                         # levanta solo postgres (puerto 5433)
# en apps/api/.env o en tu shell, exportá:
export TEST_DATABASE_URL=postgresql://cuentas:TU_PASSWORD@localhost:5433/cuentas_claras_test
docker compose exec postgres createdb -U cuentas cuentas_claras_test   # una sola vez
npm run test:e2e
```

Los e2e aplican las migraciones antes de correr (`global-setup`) y vacían las tablas de la base de test en cada caso.

## Desarrollo sin Docker para la API

Si preferís correr la API fuera de Docker (con recarga automática):

```bash
npm install
npm run prisma:generate
DATABASE_URL=postgresql://cuentas:TU_PASSWORD@localhost:5433/cuentas_claras npm run prisma:migrate   # aplica migraciones
npm run prisma:seed
npm run api:dev
```

Con `DATABASE_URL` apuntando a `localhost:5433`, no al host `postgres` de compose. El `.env` de la raíz trae el valor de la red de compose: si lo usás fuera de Docker, cambialo.

## Decisiones y ambigüedades (documentadas)

- **Redondeo de la división igualitaria:** si el monto no divide exacto, los centavos sobrantes van a los primeros participantes en orden de `userId` (orden fijo). Ej: $10,00 entre 3 → 3,34 / 3,33 / 3,33. Ver `docs/ARCHITECTURE.md`.
- **Balances simplificados:** el mensaje sugiere a quién pagar o de quién cobrar con el mínimo de pasos razonable, no con deudas pareja a pareja. El resultado es siempre el mismo para la misma entrada.
- **Fecha del gasto:** la app manda la fecha local del celular. Si la API no recibe fecha, usa la fecha UTC de hoy.
- **Desvío del enunciado:** el registro pide además el nombre (2 a 40 caracteres), porque el balance necesita un nombre para mostrar.
- **Sin edición ni borrado de gastos**: decisión de alcance.
- **Un adjunto por gasto**: subir otro lo reemplaza y borra el anterior.
- **Logout**: el JWT no se revoca en el servidor (expira a la hora). Al cerrar sesión, la app descarta el token.

## Limitaciones conocidas

- **Sin conversión de monedas.** Cada moneda tiene su propio balance: un gasto en USD no se suma con uno en ARS.
- **Sin email real.** Las notificaciones (invitaciones, eventos) se escriben en el log de la API.
- **Deep links en Expo Go:** `cuentasclaras://join?token=…` no siempre abre la app desde otra aplicación. La pantalla "Unirse con link" siempre permite pegar el link o el token a mano.
- **Los PDF se suben, pero la app no los previsualiza.** Las imágenes sí.
- **Sin límite de intentos de login** (rate limiting).
- **Sin paginación de grupos ni de miembros.**

## Troubleshooting

**`Bind for 0.0.0.0:5433 failed: port is already allocated` (o `:3000`)**
Otro programa usa el puerto. Cambiá `POSTGRES_HOST_PORT` o `API_PORT` en `.env`. Para ver qué lo usa: `lsof -i :3000`.

**`Error: Can't write to /app/node_modules/@prisma/engines`**
El motor de Prisma no quedó descargado en la imagen. Reconstruí sin caché: `docker compose build --no-cache api && docker compose up`.

**La API no arranca: `Falta DATABASE_URL` o `JWT_SECRET debe tener al menos 16 caracteres`**
Revisá `.env`. Después de cambiarlo, `npm run down && npm run up`.

**`P1001: Can't reach database server` al migrar desde fuera de Docker**
La `DATABASE_URL` apunta a `postgres:5432` (el host de compose). Fuera de Docker usá `localhost:5433`.

**Las migraciones fallan o la base quedó con datos viejos**
Si cambiaste `POSTGRES_PASSWORD` en `.env`, Postgres no la actualiza en un volumen existente. Cambiala en la base, sin perder datos: `docker compose exec postgres psql -U cuentas -d cuentas_claras -c "ALTER USER cuentas PASSWORD 'NUEVA';"`, y después actualizá `DATABASE_URL` con la misma contraseña y corré `docker compose up -d --force-recreate api`. Para empezar de cero en cambio: `docker compose down -v && npm run up` (borra la base y los adjuntos).

**En Android, la app dice "No se pudo conectar con la API"**

- Confirmá que `curl http://localhost:3000/health` responde desde tu máquina.
- Confirmá que `apps/mobile/.env` tiene `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`, y reiniciá con `npx expo start -c`.
- Si estás en un celular físico, usá la IP de la máquina, no `10.0.2.2`.

**Cambié `EXPO_PUBLIC_API_URL` y la app sigue usando la URL vieja**
Expo incrusta las variables al compilar: `npx expo start -c`.

**Permiso de cámara o galería denegado**
La app muestra un aviso con el permiso faltante. Habilitalo en los ajustes del sistema (en el emulador: Settings → Apps → Cuentas Claras → Permissions). En iOS, si ya lo rechazaste, hay que habilitarlo desde Ajustes → Cuentas Claras.

**El adjunto no sube: "El archivo supera el máximo de 5 MB" o "Solo se permiten archivos jpg, png o pdf"**
Son las reglas de la API. Las fotos de la cámara se comprimen, pero una captura muy grande puede pasar el límite: elegí otra imagen.

**`EADDRINUSE: 8081` al correr Expo**
Hay otro Metro abierto. Cerrá la otra terminal de Expo, o corré `npx expo start --port 8082`.

**Error de versión de Node o de dependencias al correr la API localmente**
La API necesita Node 22.12 o superior. Con `nvm use` se toma la versión de `.nvmrc`.

**El link de invitación no abre la app desde el navegador o las notificaciones**
Es una limitación conocida con Expo Go. Abrí la app, entrá a "Unirse con link" y pegá el link completo.

## Estructura

```
apps/api/        API NestJS (Dockerfile, prisma/, src/, test/)
apps/mobile/     App Expo (app/ con rutas, src/ con API, queries, formularios, estilos y componentes)
docs/            Arquitectura, modelo de datos, Docker, app mobile y roadmap
docker-compose.yml, .env.example, .nvmrc
```
