# App mobile: cómo está armada

Guía de las piezas de `apps/mobile` que no son obvias al leer una pantalla: de dónde salen los datos, cómo se validan los formularios, cómo se generan los tipos y dónde viven los estilos.

## Capas

```
Pantalla (app/**)  ──▶  hooks de datos (src/lib/queries.ts)  ──▶  endpoints (src/api/endpoints.ts)  ──▶  client.ts (fetch + JWT)
       │
       └──▶  formularios: react-hook-form + schema zod (src/lib/schemas.ts)
```

Las pantallas no llaman a la API directo ni guardan datos del servidor en `useState`: usan los hooks de `queries.ts`.

## Datos del servidor: TanStack Query

- **`src/lib/queryClient.ts`**: el `QueryClient` global. No reintenta los 4xx (sesión, permisos, datos inválidos: reintentar no los arregla) pero sí un corte de red o un 5xx. Al volver la app a primer plano refresca las consultas (`AppState` hace de "foco" en React Native).
- **`src/lib/queries.ts`**: un hook por endpoint.
  - Lecturas: `useGroups`, `useGroup(id)`, `useBalances(id)`, `useExpenses(id)`, `useExpense(groupId, id)`, `useInviteLinks(id)`, `useCurrencies()`. Las de pantalla vuelven a pedir los datos al volver a ella (las pantallas del stack siguen montadas debajo).
  - Escrituras: `useCreateGroup`, `useJoinGroup`, `useInviteMember`, `useCreateInviteLink`, `useRevokeInviteLink`, `useCreateExpense`.
  - Todo lo de un grupo cuelga de la clave `['groups', id]`: crear un gasto invalida ese prefijo y se refrescan detalle, balances y gastos sin tocar cada pantalla.
- **Sesión**: al cerrar sesión (o si el token vence) `AuthContext` ejecuta `queryClient.clear()`. La caché es de la sesión: otra cuenta en el mismo celular no debe ver datos de la anterior.
- **Estados**: `isPending` reemplaza al viejo `loading`; el error se muestra con `queryError(query, mutation…)`, que devuelve el primer mensaje.

## Formularios: react-hook-form + zod

- **`src/lib/schemas.ts`**: un schema por formulario (`loginSchema`, `registerSchema`, `groupSchema`, `joinSchema`, `inviteSchema`, `expenseSchema`). Reflejan las reglas de los DTOs de la API (largos, formato de moneda) para mostrar el error por campo antes de pedir nada; si la API rechaza algo, ese mensaje se muestra igual.
- `expenseSchema(currencies)` es una función porque los decimales válidos del monto dependen de la moneda elegida.
- **`FormField`** conecta un `Field` al formulario (valor, cambios y mensaje de error). Los campos que no son de texto (moneda, quién pagó, participantes, fecha) usan `Controller` directamente.
- El botón no se deshabilita mientras escribís: se valida al enviar y cada campo muestra su error.

## Tipos de la API: OpenAPI → TypeScript

`src/api/types.ts` **no se edita a mano**: son alias sobre `src/api/schema.ts`, que se genera desde el Swagger de la API.

```bash
npm run api:types   # desde la raíz
```

Hace dos cosas:

1. `apps/api`: `npm run openapi:export` compila la API y escribe `apps/api/openapi.json` (sin base de datos: Nest arma el grafo de módulos en modo `preview`, sin instanciar nada).
2. `apps/mobile`: `npm run gen:api` genera `src/api/schema.ts` con `openapi-typescript`.

Correlo cada vez que cambies un DTO de respuesta o un endpoint, y commiteá `openapi.json` y `schema.ts`. Si un tipo cambió, `npm run typecheck` marca las pantallas que quedaron desactualizadas.

Para que un endpoint aparezca bien tipado, su método de controller tiene que devolver una **clase** DTO (en `http/dto/*.dto.ts`), no una `interface` ni un objeto literal: el plugin de Swagger solo infiere clases.

## Estilos

- **`src/styles/theme.ts`**: colores y espaciados. Es el único lugar donde se definen.
- **`ui.styles.ts`**: estilos del kit de UI (`src/components/ui.tsx`).
- **`common.styles.ts`**: layouts que se repiten (filas, `flex: 1`).
- **`screens.styles.ts`** y **`pickers.styles.ts`**: estilos propios de pantallas y pickers.

Los estilos viven en `src/styles/` y no junto a la pantalla porque todo lo que está dentro de `app/` lo toma Expo Router como una ruta.

## Header y safe area

El header nativo de iOS es translúcido y el contenido pasa por debajo. `Screen` usa `contentInsetAdjustmentBehavior="automatic"`: el sistema suma el alto real del header (isla, notch, tamaño de fuente), sin números fijos. En Android el header es opaco y no hace falta nada.

El selector de moneda es un `Modal` sin header: ahí se usa `useSafeAreaInsets()` tomado **fuera** del modal, porque dentro el `SafeAreaView` no siempre devuelve el alto real de la barra de estado.

## Tests

```bash
npm test -w @cuentas-claras/mobile   # o npm test desde la raíz (corre API y app)
```

- `src/lib/*.test.ts`: lógica pura (montos, balances, fechas, schemas).
- `__tests__/*.test.tsx`: pantallas con React Native Testing Library. Están **fuera** de `app/` para que Expo Router no las tome como rutas.
- Config: `jest-expo` desde `package.json`. `@react-native/jest-preset` está en el `package.json` de la **raíz** a propósito: `jest-expo` lo busca desde la raíz del monorepo y, declarado solo en la app, npm lo deja anidado donde no lo encuentra.
- `package.json` (raíz) tiene un `overrides` para `openapi-typescript`: declara `typescript@^5` como peer y el proyecto usa TypeScript 6; el override evita instalar con `--legacy-peer-deps`, que además dejaba sin instalar el `react` que necesitan los paquetes hoisteados.
