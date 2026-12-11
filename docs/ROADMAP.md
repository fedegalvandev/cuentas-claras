# Próximas iteraciones

Lo que se decidió **dejar para después**, en el orden en que conviene hacerlo. Lo que ya está hecho (tests, TanStack Query, zod + react-hook-form, tipos desde OpenAPI, estilos separados y header con safe area) está descrito en [MOBILE.md](MOBILE.md).

## Iteración 5: recuperación de contraseña y verificación de email

**Por qué primero:** es lo que más se nota como "producto terminado" y hoy falta. Además es la base para Google SSO (mismo manejo de identidad y de email).

**API**

- Tabla de tokens de un solo uso (`password_reset_tokens`, `email_verification_tokens`): guardar el **hash** (SHA-256, igual que los links de invitación), con `expiresAt` y `usedAt`.
- Endpoints:
  - `POST /auth/forgot-password` (siempre responde 204, exista o no el email: no revela cuentas).
  - `POST /auth/reset-password` (token + contraseña nueva; marca el token como usado y descarta los otros del usuario).
  - `POST /auth/verify-email` y `POST /auth/resend-verification`.
- Casos de uso nuevos en `modules/auth/application`; el envío de mails ya tiene puerto (`Mailer`, ver ARCHITECTURE.md): falta un adaptador real (SMTP / Resend) además del de consola.
- Límite de intentos por IP y por email (hoy no hay rate limit).
- Decidir qué puede hacer un usuario sin verificar (propuesta: entrar y ver, pero no invitar ni unirse a grupos).
- Tests unitarios de los casos de uso y e2e del flujo completo (token válido, vencido, ya usado).

**Mobile**

- Pantallas: "Olvidé mi contraseña", "Nueva contraseña" y aviso "Revisá tu mail" con reenvío.
- Deep links con el esquema que ya existe (`cuentasclaras://reset?token=…`, `cuentasclaras://verify?token=…`), igual que `join`.
- Schemas zod nuevos en `src/lib/schemas.ts` y mutaciones en `queries.ts`; `npm run api:types` para traer los tipos.

## Iteración 6: Google SSO como segunda vía

**Importante:** se **suma** al login por email, no lo reemplaza (ver la conversación de diseño: dejar solo Google deja afuera a quien no tiene cuenta y ata el acceso a la configuración de Google Cloud).

- **Mobile**: obtener el `idToken` de Google (`@react-native-google-signin/google-signin` o `expo-auth-session`; el primero requiere dev build, no corre en Expo Go) y mandarlo a `POST /auth/google`.
- **API**: `LoginWithGoogleUseCase`; verifica el token con `google-auth-library`, busca o crea el usuario por email (que Google ya verificó) y devuelve **el mismo JWT propio**. Nuevo método en `UserRepository` y una tabla de identidades (`user_identities`: `provider`, `providerUserId`) para no depender solo del email.
- Decidir qué pasa si ya existe una cuenta con ese email y contraseña (propuesta: vincular solo si el email está verificado, por eso va después de la iteración 5).
- Google Cloud Console: un client ID para iOS, otro para Android y otro para el backend; documentar los pasos en `docs/`.
- **App Store:** si se ofrece login social, Apple exige también "Sign in with Apple". No aplica mientras se pruebe en Expo Go.

## Iteración 7: Zustand (solo si aparece el caso)

Hoy no hace falta: los datos del servidor los maneja TanStack Query y la sesión vive en `AuthContext`. Zustand tendría sentido para **estado de cliente compartido entre pantallas**, por ejemplo:

- Un borrador de gasto que sobreviva a cerrar la pantalla.
- Preferencias de la app (moneda por defecto, filtros).

Si se agrega, con `persist` sobre `expo-secure-store` o `AsyncStorage` según la sensibilidad del dato. No usarlo para replicar datos del servidor.

## Otras mejoras pendientes (sin iteración asignada)

| Tema                      | Qué falta                                                                                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sesión                    | Refresh token (o endpoint de renovación): hoy el JWT dura 1 h y al vencer se vuelve al login.                                                            |
| Configuración por entorno | `app.config.ts` o perfiles de EAS en vez de editar `EXPO_PUBLIC_API_URL` a mano (la IP de la Mac cambia con la red).                                     |
| Errores y observabilidad  | Error boundary en el layout raíz y Sentry (o similar) para ver crashes en dispositivos reales.                                                           |
| Accesibilidad             | Los campos ya llevan `accessibilityLabel`; falta revisar contraste, tamaños de texto dinámicos y lectores de pantalla en el resto de los componentes.    |
| Tests de la app           | Pantallas de registro, nuevo gasto (la más compleja) y flujo de invitaciones; hoy solo está cubierto el login y la lógica pura.                          |
| Tests e2e de la API       | Cubrir los DTOs nuevos (`/currencies`, `/balances`, resultado de invitación) contra el contrato de `openapi.json`.                                       |
| Estilos                   | Si el kit de UI crece, evaluar NativeWind o Tamagui; por ahora los tokens de `theme.ts` alcanzan.                                                        |
| Validación compartida     | Los schemas zod de la app y los DTOs `class-validator` de la API duplican reglas; si molesta, mover a un paquete compartido (`packages/shared`) con zod. |
