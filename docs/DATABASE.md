# Base de datos

PostgreSQL 16 con Prisma. El esquema completo está en
[`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma). Este documento
explica el modelo, las decisiones y las reglas de integridad.

## Diagrama ER

```mermaid
erDiagram
    users ||--o{ groups : "crea (created_by)"
    groups ||--o{ group_memberships : "tiene"
    users ||--o{ group_memberships : "es miembro"
    groups ||--o{ group_invitations : "tiene pendientes"
    users ||--o{ group_invitations : "envía (invited_by)"
    groups ||--o{ invite_links : "tiene"
    users ||--o{ invite_links : "crea"
    groups ||--o{ expenses : "tiene"
    users ||--o{ expenses : "paga (paid_by)"
    users ||--o{ expenses : "carga (created_by)"
    expenses ||--o{ expense_participants : "se reparte entre"
    users ||--o{ expense_participants : "participa"
    expenses ||--o| expense_attachments : "tiene adjunto"
```

## Tablas

### `users`

| Columna         | Tipo           | Null | Notas                                                   |
| --------------- | -------------- | ---- | ------------------------------------------------------- |
| `id`            | `uuid`         | no   | PK, `gen_random_uuid()`                                 |
| `email`         | `varchar(254)` | no   | `UNIQUE`. Guardado en minúsculas (la app normaliza)     |
| `password_hash` | `varchar(255)` | no   | Hash argon2id (`@node-rs/argon2`). Nunca se expone      |
| `display_name`  | `varchar(80)`  | no   | Nombre que se muestra en balances ("Te deben … de Ana") |
| `created_at`    | `timestamptz`  | no   | Default `now()`                                         |
| `updated_at`    | `timestamptz`  | no   | Lo actualiza Prisma (`@updatedAt`)                      |

### `groups`

| Columna                    | Tipo           | Null | Notas                                             |
| -------------------------- | -------------- | ---- | ------------------------------------------------- |
| `id`                       | `uuid`         | no   | PK                                                |
| `name`                     | `varchar(120)` | no   | Ej: "Viaje a Bariloche"                           |
| `description`              | `varchar(500)` | sí   | Opcional                                          |
| `default_currency`         | `char(3)`      | no   | ISO 4217. Sugerida por defecto al cargar un gasto |
| `created_by_id`            | `uuid`         | no   | FK → `users.id` (`RESTRICT`)                      |
| `created_at`, `updated_at` | `timestamptz`  | no   |                                                   |

### `group_memberships`

| Columna                    | Tipo          | Null | Notas                               |
| -------------------------- | ------------- | ---- | ----------------------------------- |
| `id`                       | `uuid`        | no   | PK                                  |
| `group_id`                 | `uuid`        | no   | FK → `groups.id` (`CASCADE`)        |
| `user_id`                  | `uuid`        | no   | FK → `users.id` (`RESTRICT`)        |
| `created_at`, `updated_at` | `timestamptz` | no   | `created_at` es la fecha de ingreso |

`UNIQUE (group_id, user_id)`: un usuario no puede estar dos veces en el mismo grupo.

### `group_invitations`

Invitaciones por email para personas que todavía no tienen cuenta.

| Columna                    | Tipo           | Null | Notas                                          |
| -------------------------- | -------------- | ---- | ---------------------------------------------- |
| `id`                       | `uuid`         | no   | PK                                             |
| `group_id`                 | `uuid`         | no   | FK → `groups.id` (`CASCADE`)                   |
| `email`                    | `varchar(254)` | no   | Minúsculas                                     |
| `invited_by_id`            | `uuid`         | no   | FK → `users.id` (`RESTRICT`)                   |
| `accepted_at`              | `timestamptz`  | sí   | `NULL` = pendiente. Se completa al registrarse |
| `created_at`, `updated_at` | `timestamptz`  | no   |                                                |

`UNIQUE (group_id, email)`. Índice en `email` para buscar al registrarse.

### `invite_links`

Links compartibles del grupo.

| Columna                    | Tipo          | Null | Notas                                                                  |
| -------------------------- | ------------- | ---- | ---------------------------------------------------------------------- |
| `id`                       | `uuid`        | no   | PK (es lo que se usa para revocar)                                     |
| `group_id`                 | `uuid`        | no   | FK → `groups.id` (`CASCADE`)                                           |
| `token_hash`               | `char(64)`    | no   | `UNIQUE`. SHA-256 hex del token. **El token nunca se guarda en claro** |
| `created_by_id`            | `uuid`        | no   | FK → `users.id` (`RESTRICT`)                                           |
| `expires_at`               | `timestamptz` | no   | Vence en 1–30 días (default 7)                                         |
| `revoked_at`               | `timestamptz` | sí   | `NULL` = no revocado. Revocar = setear esta columna                    |
| `created_at`, `updated_at` | `timestamptz` | no   |                                                                        |

### `expenses`

| Columna                    | Tipo           | Null | Notas                                                                             |
| -------------------------- | -------------- | ---- | --------------------------------------------------------------------------------- |
| `id`                       | `uuid`         | no   | PK                                                                                |
| `group_id`                 | `uuid`         | no   | FK → `groups.id` (`CASCADE`)                                                      |
| `description`              | `varchar(200)` | no   | Obligatoria                                                                       |
| `amount_minor`             | `bigint`       | no   | Unidad mínima (centavos). `CHECK (amount_minor > 0)`                              |
| `currency`                 | `char(3)`      | no   | ISO 4217. `CHECK (currency ~ '^[A-Z]{3}$')`. Puede diferir de la moneda del grupo |
| `paid_by_id`               | `uuid`         | no   | FK → `users.id` (`RESTRICT`). Quién pagó                                          |
| `created_by_id`            | `uuid`         | no   | FK → `users.id` (`RESTRICT`). Quién lo cargó                                      |
| `expense_date`             | `date`         | no   | Día del gasto (editable). Ver decisiones                                          |
| `created_at`, `updated_at` | `timestamptz`  | no   |                                                                                   |

Índices: `(group_id, expense_date DESC)` para la lista del grupo; `paid_by_id`; `created_by_id`.

### `expense_participants`

Cuánto le toca pagar a cada participante de cada gasto. Es lo que alimenta el cálculo de deudas.

| Columna                    | Tipo          | Null | Notas                                                        |
| -------------------------- | ------------- | ---- | ------------------------------------------------------------ |
| `id`                       | `uuid`        | no   | PK                                                           |
| `expense_id`               | `uuid`        | no   | FK → `expenses.id` (`CASCADE`)                               |
| `user_id`                  | `uuid`        | no   | FK → `users.id` (`RESTRICT`)                                 |
| `share_minor`              | `bigint`      | no   | Parte del gasto en unidad mínima. `CHECK (share_minor >= 0)` |
| `created_at`, `updated_at` | `timestamptz` | no   |                                                              |

`UNIQUE (expense_id, user_id)`. Índice en `user_id`.

### `expense_attachments`

Un adjunto opcional por gasto (foto o PDF). El archivo está en el storage, no en la base.

| Columna                    | Tipo           | Null | Notas                                                                |
| -------------------------- | -------------- | ---- | -------------------------------------------------------------------- |
| `id`                       | `uuid`         | no   | PK                                                                   |
| `expense_id`               | `uuid`         | no   | `UNIQUE` (1 a lo sumo). FK → `expenses.id` (`CASCADE`)               |
| `storage_key`              | `varchar(255)` | no   | `UNIQUE`. Nombre generado por el servidor (ej: `4f1c…a9.jpg`)        |
| `original_filename`        | `varchar(255)` | no   | Solo para mostrar/descargar. **Nunca se usa para escribir en disco** |
| `mime_type`                | `varchar(100)` | no   | `CHECK IN ('image/jpeg','image/png','application/pdf')`              |
| `size_bytes`               | `integer`      | no   | `CHECK (size_bytes BETWEEN 1 AND 5242880)` (5 MB)                    |
| `created_at`, `updated_at` | `timestamptz`  | no   |                                                                      |

## Decisiones de diseño

- **UUID como PK** (`gen_random_uuid()`, nativo desde PG13, sin extensiones). No revela cantidad de registros ni es predecible como un autoincremental. Costo: índices un poco más grandes; aceptable para este tamaño.
- **Montos como `bigint` en unidad mínima.** Los floats no representan decimales exactos (`0.1 + 0.2 !== 0.3`). Guardar centavos como enteros hace que las sumas y los balances sean exactos. Tope práctico: `bigint` da ~9·10¹⁸ centavos, más que suficiente. En la API el monto entra como string decimal y se convierte a centavos sin pasar por `float` (ver `ARCHITECTURE.md`).
- **Moneda como `char(3)` ISO 4217.** Largo fijo, sin tabla de monedas: la lista viene de `Intl` (ver `ARCHITECTURE.md`), así que no hace falta una FK. El `CHECK` valida el formato, no la existencia del código; esa validación la hace la app contra la lista.
- **Decimales por moneda**: no se guardan en la base. Se leen de `Intl.NumberFormat` (`maximumFractionDigits`) al convertir la entrada: USD/ARS → 2, JPY → 0.
- **`expense_date` es `date`, no `timestamptz`.** "El gasto fue el 14 de marzo" es un día calendario, no un instante. Con `timestamptz` un gasto cargado a las 22:00 en Argentina caería al día siguiente en UTC.
- **`created_at`/`updated_at` en `timestamptz`** en todas las tablas, para tener auditoría uniforme.
- **Soft delete: no.** El MVP no tiene borrado de gastos, grupos ni usuarios, así que no hay nada que "esconder". Si se agrega después, se hace con una columna `deleted_at` y filtros en los repositorios. Revocar un link usa `revoked_at` porque ahí el historial sí importa.
- **Nombres**: snake_case y tablas en plural, como pidió el enunciado. En Prisma se usan camelCase con `@map` / `@@map`.
- **Naming de FK en Prisma**: `*_id` en la base; el campo de relación en Prisma es el mismo concepto sin `_id`.

## Reglas de `ON DELETE`

| FK                                                                                                                                                                            | Regla      | Por qué                                                                                                 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| `groups.created_by_id`                                                                                                                                                        | `RESTRICT` | No se puede borrar un usuario que creó grupos. Sin endpoint de borrado de usuarios, es la opción segura |
| `group_memberships.group_id`, `group_invitations.group_id`, `invite_links.group_id`, `expenses.group_id`                                                                      | `CASCADE`  | Son datos del grupo; sin grupo no tienen sentido                                                        |
| `group_memberships.user_id`, `expenses.paid_by_id`, `expenses.created_by_id`, `expense_participants.user_id`, `group_invitations.invited_by_id`, `invite_links.created_by_id` | `RESTRICT` | Un gasto sin pagador o un participante sin usuario rompe el balance. Mejor bloquear que perder datos    |
| `expense_participants.expense_id`, `expense_attachments.expense_id`                                                                                                           | `CASCADE`  | Partes del gasto                                                                                        |

## Reglas de integridad

**En la base (constraints, indexes):**

1. PK UUID en todas las tablas.
2. `UNIQUE (group_id, user_id)` en `group_memberships`.
3. `UNIQUE (group_id, email)` en `group_invitations`.
4. `UNIQUE (token_hash)` en `invite_links`.
5. `UNIQUE (email)` en `users` (en minúsculas).
6. `UNIQUE (expense_id, user_id)` en `expense_participants`.
7. `UNIQUE (expense_id)` en `expense_attachments` (un adjunto por gasto).
8. `UNIQUE (storage_key)` en `expense_attachments`.
9. `CHECK (amount_minor > 0)` en `expenses`.
10. `CHECK (currency ~ '^[A-Z]{3}$')` en `expenses`.
11. `CHECK (share_minor >= 0)` en `expense_participants`.
12. `CHECK (mime_type IN (...))` y `CHECK (size_bytes BETWEEN 1 AND 5242880)` en `expense_attachments`.
13. `CHECK (expires_at > created_at)` en `invite_links`.
14. `CHECK (default_currency ~ '^[A-Z]{3}$')` en `groups`.
15. Índices en todas las FK (algunos vienen cubiertos por un UNIQUE compuesto, ver comentarios en el schema).

Estos `CHECK` están al final de `apps/api/prisma/migrations/*_init/migration.sql`, agregados a mano sobre el SQL que generó Prisma (Prisma no los modela). No rompen la consistencia con `schema.prisma`: `prisma migrate diff` entre la base migrada y el schema da "No difference detected". **Índices parciales: no se usaron**; ninguna consulta los necesita y un índice parcial que no figure en el schema haría que Prisma detecte diferencias.

Para agregar un cambio futuro: `npx prisma migrate dev --create-only --name <cambio>`, editar el SQL, y aplicar con `npx prisma migrate dev`.

**En la aplicación (no los puede expresar la base sin triggers):**

- La suma de `expense_participants.share_minor` de un gasto **debe ser igual** a `expenses.amount_minor`. Se garantiza en el dominio (la estrategia de división produce shares que suman el total) y se escribe todo en una sola transacción.
- Quien paga y los participantes deben ser **miembros del grupo** al momento de cargar el gasto.
- Un gasto tiene **al menos un participante**.
- Los emails se normalizan a minúsculas antes de guardar o comparar.
- Un link revocado o vencido no sirve para unirse.

Si la app fallara en la primera regla, los balances quedarían descuadrados. Por eso hay tests unitarios del dominio que verifican la suma exacta (ver `ARCHITECTURE.md`, sección de división).

## Cómo se registra un usuario que estaba invitado

En una sola transacción, al registrarse con `email`:

1. Se crea el `users`.
2. Se buscan `group_invitations` con ese email y `accepted_at IS NULL`.
3. Por cada una se crea `group_memberships` (si no existe) y se setea `accepted_at = now()`.

## Seed

`apps/api/prisma/seed.ts` crea:

- `test@example.com`, `ana@example.com`, `luis@example.com` (password de prueba solo en el seed y en el README).
- Un grupo "Cena de viernes" con varios gastos en ARS y USD, con y sin subconjunto de participantes, para probar balances de inmediato.
