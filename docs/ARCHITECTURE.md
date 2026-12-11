# Arquitectura

Monorepo local para practicar desarrollo full stack. Sin despliegue a producción.

```
Expo app (apps/mobile) ──HTTP/JSON + JWT──▶ NestJS API (apps/api) ──Prisma──▶ PostgreSQL 16
                                                     │
                                                     └──▶ volumen local (adjuntos)
```

## Decisiones generales

| Tema                         | Decisión                                                                          | Motivo                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Monorepo                     | **npm workspaces** (`apps/*`)                                                     | Sin Turborepo ni Nx: dos proyectos no lo justifican                                                     |
| Mobile                       | Expo + **Expo Router**                                                            | Rutas por archivo, menos código de navegación que React Navigation a mano                               |
| Cliente HTTP (mobile)        | `fetch` nativo                                                                    | Sin axios: la API es chica                                                                              |
| Datos del servidor (mobile)  | **TanStack Query**                                                                | Caché, reintentos e invalidación tras cada mutación, en vez de `useState` + `useEffect` por pantalla    |
| Formularios (mobile)         | **react-hook-form** + **zod**                                                     | Error por campo y reglas en un schema por formulario; la API sigue siendo la fuente de verdad           |
| Tipos de la API (mobile)     | **openapi-typescript** sobre el Swagger de la API                                 | Los tipos no se escriben a mano: si cambia un DTO, el compilador marca lo que dejó de coincidir         |
| Token en el celular          | `expo-secure-store`                                                               | Guardar el JWT en `AsyncStorage` es inseguro                                                            |
| Hash de password             | **`@node-rs/argon2`**                                                             | Binarios precompilados: no requiere compilar en Docker (a diferencia de `argon2` nativo)                |
| Hash del token de invitación | **SHA-256**                                                                       | El token ya tiene 256 bits de entropía aleatoria; un hash lento (argon2) no agrega seguridad y sí costo |
| JWT                          | `@nestjs/jwt`, expiración 1 h, sin refresh                                        | Simple. Logout = el cliente descarta el token (ver limitaciones)                                        |
| Validación                   | `class-validator` + `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`) | Pedido en el enunciado                                                                                  |
| Docs de API                  | `@nestjs/swagger` en `/docs`                                                      | Pedido en el enunciado                                                                                  |
| Tests de API                 | Jest: unitarios de `domain` + e2e con Postgres real (Docker)                      | Pedido en el enunciado                                                                                  |

## Versiones (verificadas con `npm view` al instalar, 2026-11-30)

| Paquete                                                  | Versión                                                | Nota                                                                                                                                                                                                                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NestJS (`core`, `common`, `platform-express`, `testing`) | 12.6.3                                                 | **Es ESM-only.** La API compila a CommonJS y Node hace `require()` de ESM (requiere Node ≥ 22.12; se usa `module: node20` en `tsconfig`). Jest corre con `NODE_OPTIONS=--experimental-vm-modules` (ya está en los scripts)                                                         |
| TypeScript                                               | 6.0.3                                                  | `@nestjs/schematics@12` exige `>= 6`                                                                                                                                                                                                                                               |
| Prisma + `@prisma/client`                                | 7.10.1                                                 | Se fija la 7.x estable: el tag `latest` de `prisma` hoy apunta a un RC de la 8. En Prisma 7 el cliente se genera en `src/generated/prisma` (no está en git; `npm run prisma:generate`), la URL de la base va en `prisma.config.ts` y se usa el driver adapter `@prisma/adapter-pg` |
| `@node-rs/argon2`                                        | 2.2.2                                                  |                                                                                                                                                                                                                                                                                    |
| Jest / ts-jest                                           | 30.5.2 / 29.4.15                                       |                                                                                                                                                                                                                                                                                    |
| Expo SDK                                                 | 58 (`expo@~58.1.0`), React Native 0.88, Expo Router 58 | Dependencias instaladas con `npx expo install` para respetar el SDK                                                                                                                                                                                                                |

## Alcance y desvíos del enunciado

- **Desvío aprobado:** el registro pide además `displayName` (obligatorio, 2 a 40 caracteres). El enunciado pedía solo email y password, pero el balance necesita un nombre para mostrar ("Te deben … de Ana").
- **Fuera de alcance (por decisión):** no se pueden **editar ni borrar gastos** (ni grupos, ni miembros). Los gastos cargados son definitivos. Es la opción más simple y evita tener que recalcular/auditar balances.
- **Adjuntos:** un solo adjunto por gasto. `PUT` lo reemplaza y el adaptador de storage borra el archivo anterior. `GET` del adjunto exige ser miembro del grupo (si no, 404).
- **Invitaciones por link:** deep link `cuentasclaras://join?token=…`; la pantalla "Unirse con link" **siempre** permite pegar el link (o el token) a mano. En Expo Go los deep links entre apps no siempre llegan, y si la app se abre por el link sin sesión iniciada, hay que iniciar sesión y pegar el link.

## Estructura de carpetas

```
cuentas-claras/
├── package.json                  # workspaces: apps/*
├── docker-compose.yml            # postgres + api
├── .env.example                  # sin secretos reales
├── README.md
├── docs/
│   ├── ARCHITECTURE.md           # este documento
│   └── DATABASE.md
├── apps/
│   ├── api/                      # NestJS
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/       # migraciones versionadas
│   │   │   └── seed.ts
│   │   ├── src/
│   │   │   ├── main.ts           # bootstrap, Swagger, filtro global, pipes
│   │   │   ├── app.module.ts
│   │   │   ├── config/           # lectura y validación de variables de entorno
│   │   │   ├── shared/
│   │   │   │   ├── domain/       # DomainError base, tipos de Money compartidos
│   │   │   │   ├── http/         # JwtAuthGuard, @CurrentUser(), DomainErrorFilter
│   │   │   │   └── infrastructure/prisma/   # PrismaService (global)
│   │   │   └── modules/
│   │   │       ├── auth/
│   │   │       ├── users/        # (puede vivir dentro de auth si es chico)
│   │   │       ├── currencies/
│   │   │       ├── groups/       # grupos, membresías, invitaciones, invite links
│   │   │       ├── expenses/     # gastos, división (strategy/factory), adjuntos
│   │   │       ├── balances/     # cálculo de deudas (domain puro)
│   │   │       ├── attachments/  # puerto de storage + adaptador local
│   │   │       ├── notifications/# listeners de eventos + puerto mailer
│   │   │       └── health/
│   │   │
│   │   │   # Cada módulo de feature tiene las 4 capas:
│   │   │   # modules/<feature>/
│   │   │   #   domain/          reglas puras: entidades, value objects, errores, interfaces de repo, eventos
│   │   │   #   application/     casos de uso (services), puertos
│   │   │   #   infrastructure/  implementaciones: repos Prisma, adaptadores (storage, mailer)
│   │   │   #   http/            controllers, DTOs, mappers
│   │   │   #   <feature>.module.ts
│   │   └── test/                 # e2e (supertest)
│   └── mobile/                   # Expo
│       ├── app/                  # rutas de Expo Router (ver "Pantallas")
│       │   ├── _layout.tsx
│       │   ├── (auth)/           # login, register
│       │   ├── (app)/            # requiere sesión
│       │   └── join.tsx
│       ├── src/
│       │   ├── api/              # cliente fetch, endpoints, types.ts y schema.ts (generado desde OpenAPI)
│       │   ├── auth/             # contexto de sesión + secure store
│       │   ├── lib/              # queries.ts (TanStack Query), schemas.ts (zod), money.ts (formato)
│       │   ├── components/       # kit de UI (ui.tsx), FormField y pickers
│       │   └── styles/           # theme.ts (tokens) y StyleSheets separados de los componentes
│       ├── __tests__/            # tests de pantallas (fuera de app/ para que no sean rutas)
│       └── app.json
```

Regla de dependencias (de afuera hacia adentro):

```
http  ──▶  application  ──▶  domain  ◀──  infrastructure
                                 ▲
                 (infrastructure implementa interfaces definidas en domain)
```

- `domain` no importa nada de Nest, Prisma ni HTTP.
- `application` orquesta: carga datos con repositorios, llama funciones de dominio, guarda, emite eventos.
- `infrastructure` implementa lo que `domain`/`application` declaran (Prisma, disco, consola).
- `http` traduce JSON ↔ comandos y entidades ↔ DTOs.

## Flujo de una request

Ejemplo: `POST /groups/:id/expenses`

```
Cliente ──▶ JwtAuthGuard          valida el JWT y carga req.user
        ──▶ ValidationPipe        valida el body contra CreateExpenseDto (class-validator)
        ──▶ ExpensesController    arma el comando (userId del @CurrentUser(), groupId de la ruta)
        ──▶ CreateExpenseUseCase  (application)
              1. GroupRepository.findMembership(groupId, userId)  → si no es miembro: NotFound
              2. parseAmount(amount, currency)                    → domain: string → centavos
              3. SplitStrategyFactory.create(splitMode)           → domain: Equal o SelectedMembers
              4. strategy.split(amountMinor, members, ...)        → domain: shares que suman el total
              5. ExpenseRepository.create(expense)                → infrastructure: transacción Prisma
              6. eventBus.emit(ExpenseCreated)                    → después de commit
        ──▶ ExpenseMapper         entidad de dominio → ExpenseResponseDto
Cliente ◀── 201 JSON
```

Errores: cualquier `DomainError` lanzado en el dominio o la aplicación llega al `DomainErrorFilter` global, que lo convierte en HTTP (tabla más abajo). Los errores de validación de DTOs los devuelve `ValidationPipe` con 400.

Formato de error:

```json
{ "statusCode": 409, "code": "EMAIL_TAKEN", "message": "Ya existe una cuenta con ese email" }
```

| Código de dominio             | HTTP | Cuándo                                                                      |
| ----------------------------- | ---- | --------------------------------------------------------------------------- |
| `INVALID_CREDENTIALS`         | 401  | Login con email/password incorrectos (mismo mensaje para ambos casos)       |
| `EMAIL_TAKEN`                 | 409  | Registro con email existente                                                |
| `GROUP_NOT_FOUND`             | 404  | El grupo no existe **o el usuario no es miembro** (no revelamos que existe) |
| `EXPENSE_NOT_FOUND`           | 404  | Gasto inexistente en ese grupo                                              |
| `ALREADY_MEMBER`              | 409  | Invitar a alguien que ya está en el grupo                                   |
| `ALREADY_INVITED`             | 409  | Invitación pendiente duplicada                                              |
| `INVITE_LINK_INVALID`         | 400  | Token inexistente, revocado o vencido (mismo mensaje: no damos pistas)      |
| `INVALID_AMOUNT`              | 422  | Monto mal formado, cero, negativo o con más decimales que la moneda         |
| `UNSUPPORTED_CURRENCY`        | 422  | Código ISO que no está en la lista                                          |
| `PARTICIPANT_NOT_MEMBER`      | 422  | Pagador o participante que no pertenece al grupo                            |
| `NO_PARTICIPANTS`             | 422  | División "seleccionados" sin ningún participante                            |
| `ATTACHMENT_TYPE_NOT_ALLOWED` | 415  | Archivo que no es jpg, png ni pdf (validado por magic bytes)                |
| `ATTACHMENT_TOO_LARGE`        | 413  | Más de 5 MB                                                                 |

## Endpoints

Base: `http://localhost:3000`. Todas las rutas (salvo las marcadas "público") piden `Authorization: Bearer <jwt>`.

### Sistema

| Método | Ruta      | Auth    | Descripción                                    |
| ------ | --------- | ------- | ---------------------------------------------- |
| GET    | `/health` | público | Estado de la API y ping a la base (`SELECT 1`) |

### Auth

| Método | Ruta             | Auth    | Body                               | Respuesta                                                                |
| ------ | ---------------- | ------- | ---------------------------------- | ------------------------------------------------------------------------ |
| POST   | `/auth/register` | público | `{ email, password, displayName }` | `201 { accessToken, user }`. Acepta invitaciones pendientes de ese email |
| POST   | `/auth/login`    | público | `{ email, password }`              | `200 { accessToken, user }`                                              |
| GET    | `/auth/me`       | sí      | —                                  | `200 user`                                                               |
| POST   | `/auth/logout`   | sí      | —                                  | `204`. Sin estado en servidor (ver limitaciones)                         |

### Monedas

| Método | Ruta          | Auth    | Respuesta                                                                      |
| ------ | ------------- | ------- | ------------------------------------------------------------------------------ |
| GET    | `/currencies` | público | `200 [{ code: "ARS", name: "peso argentino", symbol: "$", minorUnits: 2 }, …]` |

### Grupos

| Método | Ruta          | Body                                      | Respuesta                                              |
| ------ | ------------- | ----------------------------------------- | ------------------------------------------------------ |
| POST   | `/groups`     | `{ name, description?, defaultCurrency }` | `201 group` (el creador queda como miembro)            |
| GET    | `/groups`     | —                                         | `200 group[]` de los grupos del usuario                |
| GET    | `/groups/:id` | —                                         | `200 { ...group, members: [{ userId, displayName }] }` |

### Invitaciones por email

| Método | Ruta                      | Body        | Respuesta                                                                                            |
| ------ | ------------------------- | ----------- | ---------------------------------------------------------------------------------------------------- |
| POST   | `/groups/:id/invitations` | `{ email }` | `201 { status: "added" }` si el usuario ya existía, o `201 { status: "invited" }` si queda pendiente |

### Links de invitación

| Método | Ruta                               | Body                                    | Respuesta                                                             |
| ------ | ---------------------------------- | --------------------------------------- | --------------------------------------------------------------------- |
| POST   | `/groups/:id/invite-links`         | `{ expiresInDays?: 1..30 }` (default 7) | `201 { id, url, token, expiresAt }`. **El token se muestra solo acá** |
| GET    | `/groups/:id/invite-links`         | —                                       | `200 [{ id, expiresAt, revokedAt, createdAt }]` (sin token)           |
| DELETE | `/groups/:id/invite-links/:linkId` | —                                       | `204`. Marca `revoked_at`                                             |
| POST   | `/groups/join`                     | `{ token }`                             | `200 group`. Si ya era miembro, devuelve el grupo igual               |

`url` tiene la forma `cuentasclaras://join?token=<token>` (ver "Decisiones abiertas").

### Gastos

| Método | Ruta                                     | Body                         | Respuesta                                                                |
| ------ | ---------------------------------------- | ---------------------------- | ------------------------------------------------------------------------ |
| POST   | `/groups/:id/expenses`                   | ver `CreateExpenseDto` abajo | `201 expense`                                                            |
| GET    | `/groups/:id/expenses?limit=20&offset=0` | —                            | `200 { items: expense[], total }`, orden por fecha desc. `limit` máx 100 |
| GET    | `/groups/:id/expenses/:expenseId`        | —                            | `200 expense` con participantes y metadatos del adjunto                  |

`CreateExpenseDto`:

```json
{
  "description": "Cena en La Perla",
  "amount": "1500.50",
  "currency": "ARS",
  "paidByUserId": "uuid",
  "splitMode": "ALL",
  "participantUserIds": ["uuid", "uuid"],
  "expenseDate": "2026-11-29"
}
```

- `amount`: **string decimal**, nunca número (evita floats en el camino).
- `splitMode`: `ALL` (todos los miembros) o `SELECTED` (requiere `participantUserIds` con ≥ 1 elemento).
- `expenseDate`: opcional, `YYYY-MM-DD`. Si falta, el servidor usa la fecha UTC de hoy. La app siempre lo envía con la fecha local del celular.

### Adjuntos

| Método | Ruta                                         | Body                                | Respuesta                                    |
| ------ | -------------------------------------------- | ----------------------------------- | -------------------------------------------- |
| PUT    | `/groups/:id/expenses/:expenseId/attachment` | `multipart/form-data`, campo `file` | `200 attachment` (reemplaza si ya existía)   |
| GET    | `/groups/:id/expenses/:expenseId/attachment` | —                                   | `200` binario con `Content-Type` del archivo |

### Balances

| Método | Ruta                   | Respuesta                                                                                                                                                  |
| ------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/groups/:id/balances` | `200 { currencies: [{ currency, members: [{ userId, displayName, netMinor }], settlements: [{ fromUserId, fromName, toUserId, toName, amountMinor }] }] }` |

La app filtra los `settlements` del usuario logueado y arma el texto ("Te deben …" / "Debés …").

## Pantallas (mobile)

Navegación con Expo Router. `(app)/_layout.tsx` redirige a login si no hay sesión.

| Ruta                                     | Pantalla          | Qué muestra / hace                                                                                                                                         | Endpoints                                                                           |
| ---------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `(auth)/login`                           | Login             | Email, password, botón entrar, link a registro                                                                                                             | `POST /auth/login`                                                                  |
| `(auth)/register`                        | Registro          | Nombre, email, password                                                                                                                                    | `POST /auth/register`                                                               |
| `(app)/index`                            | Lista de grupos   | Grupos del usuario, botón "+ Nuevo grupo", botón "Unirse con link", logout                                                                                 | `GET /groups`                                                                       |
| `(app)/groups/new`                       | Nuevo grupo       | Nombre, descripción opcional, moneda por defecto (selector)                                                                                                | `GET /currencies`, `POST /groups`                                                   |
| `(app)/groups/[id]/index`                | Detalle del grupo | **Bloque de balance por moneda** con el mensaje del usuario; lista de gastos; botones "Agregar gasto" y "Miembros"                                         | `GET /groups/:id`, `GET /groups/:id/balances`, `GET /groups/:id/expenses`           |
| `(app)/groups/[id]/members`              | Miembros          | Lista de miembros; invitar por email (muestra si quedó agregado o pendiente); crear link (con botón compartir); lista de links con revocar                 | `GET /groups/:id`, `POST /groups/:id/invitations`, `POST/GET/DELETE …/invite-links` |
| `(app)/groups/[id]/expenses/new`         | Nuevo gasto       | Descripción, monto + selector de moneda, pagó (selector), división (todos / seleccionados con checkboxes), fecha (date picker), adjunto (cámara o galería) | `GET /currencies`, `POST …/expenses`, `PUT …/attachment`                            |
| `(app)/groups/[id]/expenses/[expenseId]` | Detalle del gasto | Datos, participantes y su parte, miniatura/botón del adjunto                                                                                               | `GET …/expenses/:expenseId`, `GET …/attachment`                                     |
| `join`                                   | Unirse con link   | Recibe el token (deep link o pegado manual) y une al grupo                                                                                                 | `POST /groups/join`                                                                 |

Pantalla de login y registro: el token se guarda en secure store y se envía en cada request.

## Cálculo de división

### Reglas de redondeo (determinísticas)

Dado un total `T` en centavos (`T > 0`) y `n` participantes:

1. Ordenar los participantes por `userId` ascendente (comparación de strings). Así el resultado no depende del orden en que llegan.
2. `base = floor(T / n)`, `resto = T - base * n`.
3. Los **primeros `resto` participantes** de la lista ordenada reciben `base + 1`; el resto recibe `base`.
4. Invariante: `Σ shares = T` exacto, siempre.

Ejemplos:

- `1000` entre 3 → `334, 333, 333`.
- `1` entre 3 → `1, 0, 0`. Un share en `0` es válido (`share_minor >= 0`): esa persona figura como participante pero no debe nada.
- `100000` entre 3 → `33334, 33333, 33333`.

Se documenta en el README porque es el comportamiento que el usuario verá en el detalle del gasto.

### Estrategias (Strategy)

Interfaz `SplitStrategy`:

```ts
interface SplitInput {
  totalMinor: bigint;
  groupMemberIds: string[]; // todos los miembros del grupo
  selectedUserIds?: string[]; // solo para SELECTED
}
interface SplitStrategy {
  split(input: SplitInput): { userId: string; shareMinor: bigint }[]; // suma == totalMinor
}
```

- `EqualSplitStrategy`: `memberIds` = todos los miembros del grupo. Aplica la regla de redondeo.
- `SelectedMembersSplitStrategy`: `memberIds` = los elegidos con checkbox. Valida que haya ≥ 1 y que todos sean miembros. Aplica la misma regla de redondeo sobre el subconjunto.

Ambas comparten la función pura `distributeEqually(totalMinor, ids)`, así la regla de redondeo vive en un solo lugar.

### Factory

`SplitStrategyFactory.create(splitMode)` devuelve la estrategia según `ALL | SELECTED`. Si el valor no es conocido, lanza `DomainError`. Hoy hay dos casos; el factory existe para que agregar, por ejemplo, división por porcentajes no toque al caso de uso.

### Parseo de montos

`parseAmount("1500.50", "ARS")` en domain:

1. Regex `^\d+(\.\d+)?$`. Rechaza signos, notación científica, comas y espacios.
2. Decimales permitidos = `minorUnits` de la moneda (de `Intl`). Más decimales → `INVALID_AMOUNT`.
3. Se quita el punto y se rellena con ceros a la derecha hasta `minorUnits`: `"1500.5"` con 2 decimales → `"150050"` → `150050n` (bigint).
4. `0` o negativo → `INVALID_AMOUNT`.

Sin `Number`, sin `parseFloat`, sin multiplicar por 100.

## Cálculo de balances

Todo se calcula **por moneda**. Funciones puras en `balances/domain`.

### Saldo neto por usuario

Para cada moneda `c` y cada usuario `u`:

```
netMinor[u] = Σ amount_minor de gastos en c pagados por u
            − Σ share_minor de u en gastos en c
```

- `netMinor > 0`: le deben plata.
- `netMinor < 0`: debe plata.
- `netMinor = 0`: está al día.
- Invariante: `Σ_u netMinor[u] = 0` en cada moneda. Es un test unitario obligatorio.

### Transferencias sugeridas (simplificación)

Algoritmo determinístico de dos punteros:

1. `acreedores` = usuarios con `netMinor > 0`, ordenados por monto desc y luego por `userId` asc.
2. `deudores` = usuarios con `netMinor < 0`, con monto absoluto, mismo orden.
3. Mientras existan ambos: `monto = min(deuda, crédito)`. Se emite `{ from: deudor, to: acreedor, amountMinor: monto }`, se resta de ambos y se avanza el que quedó en 0.

Resultado: cada usuario aparece como pagador **o** como cobrador en una moneda, nunca en los dos sentidos. Así el mensaje es claro: "Te deben X de Ana" o "Debés Y a Pedro".

No es garantizadamente el mínimo número de transferencias (el problema exacto es NP-difícil en general). Es suficiente y predecible.

### Mensaje para el usuario logueado

Por cada moneda del grupo, la app toma los `settlements` donde el usuario es `from` o `to`:

- Si cobra: `Te deben {monto} {moneda} de {nombre}`
- Si paga: `Debés {monto} {moneda} a {nombre}`
- Si no tiene nada en esa moneda: `Estás al día en {moneda}`

El monto se formatea con `Intl.NumberFormat` (en el cliente) usando los decimales de la moneda.

## Adjuntos

- **Tipos permitidos**: `image/jpeg`, `image/png`, `application/pdf`.
- **Validación**: el `Content-Type` que manda el cliente no alcanza. Se revisan los **magic bytes** del archivo: JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, PDF `25 50 44 46` (`%PDF`).
- **Tamaño máximo**: 5 MB (`5 * 1024 * 1024` bytes).
- **Nombre en disco**: `<uuid><ext>` generado por el servidor. El `originalFilename` se guarda solo como metadato.
- **Reemplazo**: `PUT` reemplaza el adjunto. El archivo anterior se borra del storage después del commit.
- **Storage**: directorio `ATTACHMENTS_DIR` (default `./uploads`). En Docker, es un volumen montado en `/app/uploads`.

### Puerto de storage

```ts
// modules/attachments/application/attachment-storage.port.ts
export interface AttachmentStoragePort {
  save(key: string, data: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
}
```

Adaptador hoy: `LocalDiskStorageAdapter`. Para pasar a S3 se escribe `S3StorageAdapter` con la misma interfaz y se cambia el provider en el módulo. Nada más cambia.

## Eventos de dominio

Se usan `@nestjs/event-emitter`.

| Evento           | Lo emite                                                              | Listener                                                       |
| ---------------- | --------------------------------------------------------------------- | -------------------------------------------------------------- |
| `ExpenseCreated` | `CreateExpenseUseCase`, después del commit                            | `notifications`: log con el resumen del gasto                  |
| `MemberInvited`  | `InviteMemberUseCase` y `RegisterUserUseCase` (al aceptar invitación) | `notifications`: manda email vía `MailerPort` (consola en dev) |

Los eventos se emiten **después** de la transacción. Si un listener falla, no revierte el gasto; el error se loguea.

## Puerto de mailer

```ts
// modules/notifications/application/mailer.port.ts
export interface MailerPort {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}
```

Adaptador dev: `ConsoleMailerAdapter` (escribe en el log de Nest). Sin SMTP.

## Patrones aplicados

Cada patrón lleva un comentario al inicio de su archivo con el formato `// PATRÓN: <nombre> - <qué>, <dónde>, <por qué>`.

| Patrón                                  | Dónde (archivo principal)                                                                                                                                                                                                       | Por qué acá                                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Repository**                          | Interfaces: `modules/groups/domain/group.repository.ts`, `modules/expenses/domain/expense.repository.ts`, `modules/auth/domain/user.repository.ts`, etc. Implementación: `modules/*/infrastructure/prisma-*.repository.ts`      | Aísla las reglas de Prisma. El dominio y los casos de uso no conocen la base; los tests unitarios usan un repo en memoria |
| **Ports & Adapters**                    | Storage: `modules/attachments/application/attachment-storage.port.ts` → `infrastructure/local-disk-storage.adapter.ts`. Mailer: `modules/notifications/application/mailer.port.ts` → `infrastructure/console-mailer.adapter.ts` | Son los bordes con el mundo externo. Cambiar disco por S3 o consola por SMTP no toca la aplicación                        |
| **Strategy**                            | `modules/expenses/domain/split-strategy.ts` (interfaz), `equal-split.strategy.ts`, `selected-members-split.strategy.ts`                                                                                                         | Hay varias formas de dividir que comparten la misma firma y se eligen en runtime                                          |
| **Factory**                             | `modules/expenses/domain/split-strategy.factory.ts`                                                                                                                                                                             | Centraliza la elección de la estrategia según el `splitMode` del input, así el caso de uso no tiene `if/switch`           |
| **Domain Events**                       | Eventos: `modules/expenses/domain/events/expense-created.event.ts`, `modules/groups/domain/events/member-invited.event.ts`. Listeners: `modules/notifications/application/*.listener.ts`                                        | Desacopla la creación de un gasto de sus efectos secundarios (log, email)                                                 |
| **Guards**                              | `shared/http/guards/jwt-auth.guard.ts`                                                                                                                                                                                          | Autenticación antes del controller, en un solo lugar                                                                      |
| **Decorators**                          | `shared/http/decorators/current-user.decorator.ts` (`@CurrentUser()`)                                                                                                                                                           | Evita leer `req.user` a mano en cada controller                                                                           |
| **DTO + Mapper**                        | DTOs: `modules/*/http/dto/`. Mappers: `modules/*/http/mappers/` (entidad → DTO) y `modules/*/infrastructure/mappers/` (fila Prisma → entidad)                                                                                   | Lo que entra y sale por HTTP no es lo que vive en el dominio. Cambiar la API no obliga a cambiar el modelo                |
| **Typed domain errors + filtro global** | Errores: `modules/*/domain/*.errors.ts` (extienden `shared/domain/domain-error.ts`). Filtro: `shared/http/filters/domain-error.filter.ts`                                                                                       | El dominio no sabe de HTTP. El filtro es el único lugar que traduce error → status                                        |

## Pruebas

| Qué                                                                      | Dónde                                        | Herramienta                                |
| ------------------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------ |
| Dominio: división, redondeo, subconjunto, balance neto, parseo de montos | `apps/api/src/modules/*/domain/**/*.spec.ts` | Jest, sin Nest ni DB                       |
| E2E: registro/login y creación de gasto                                  | `apps/api/test/*.e2e-spec.ts`                | Jest + supertest contra Postgres de Docker |
| Mobile: formato de montos, balances, fechas y schemas de formularios     | `apps/mobile/src/lib/*.test.ts`              | Jest (`jest-expo`), sin renderizar         |
| Mobile: flujo de la pantalla de login                                    | `apps/mobile/__tests__/*.test.tsx`           | Jest + React Native Testing Library        |

Casos mínimos de dominio obligatorios:

- Igualitaria: 3 personas, total divisible y no divisible.
- Redondeo: `1` entre 3 → `1, 0, 0`; `100000` entre 3.
- Subconjunto: 2 de 4 miembros; el pagador no participa.
- Balance neto por moneda con dos monedas en el mismo grupo: `Σ = 0` por moneda.
- Transferencias: el resultado deja a todos en cero.

## Limitaciones conocidas

- **Sin conversión de monedas.** Cada moneda tiene su propio balance. Un gasto en USD no se suma con uno en ARS.
- **Logout sin revocación.** Como el JWT es stateless, el token sigue siendo válido hasta que vence (1 h). El cliente lo borra al hacer logout.
- **Sin edición ni borrado de gastos ni de grupos.** Decisión de alcance (ver arriba).
- **Un solo adjunto por gasto.** `PUT` reemplaza. Los PDF se suben pero la app no los previsualiza (las imágenes sí).
- **Sin email real.** El mailer es de consola.
- **Sin límite de intentos de login** (rate limiting). Fuera de alcance en un proyecto local.
- **Lista de monedas desde `Intl`.** Depende de los datos ICU del runtime de Node; los nombres salen en español.
- **Fecha por defecto en UTC** si el cliente no manda `expenseDate`. La app siempre lo envía.
- **Sin paginación en miembros ni en grupos.** Es un proyecto de práctica.
- **Totales grandes**: los montos viajan como número JSON (`amountMinor`), seguro hasta `Number.MAX_SAFE_INTEGER` centavos (~9·10¹⁵, o sea ~90 billones de pesos con 2 decimales).

## Decisiones tomadas en la Fase 1 (aprobadas)

1. `displayName` obligatorio en el registro (2 a 40 caracteres): desvío del enunciado, documentado arriba.
2. **Saldos simplificados** con algoritmo determinístico (dos punteros, desempate por `userId`). Hay tests que verifican que la misma entrada, en cualquier orden, da siempre el mismo resultado.
3. Deep link `cuentasclaras://join?token=…` con pegado manual del link como alternativa obligatoria.
4. Un adjunto por gasto; `PUT` reemplaza y borra el archivo anterior; `GET` valida pertenencia al grupo.
5. Sin edición ni borrado de gastos.
