// Lectura y validación de variables de entorno al arrancar: falla rápido si falta algo.
export interface Env {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  attachmentsDir: string;
  attachmentMaxBytes: number;
  appLinkScheme: string;
}

// Tope duro: coincide con el CHECK de expense_attachments.size_bytes en la base (5 MB).
// ATTACHMENT_MAX_BYTES solo puede bajarlo, nunca subirlo.
export const ATTACHMENT_HARD_LIMIT_BYTES = 5 * 1024 * 1024;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  if (!source.DATABASE_URL) throw new Error('Falta DATABASE_URL');
  const jwtSecret = source.JWT_SECRET ?? '';
  if (jwtSecret.length < 16) throw new Error('JWT_SECRET debe tener al menos 16 caracteres');
  const attachmentMaxBytes = Number(source.ATTACHMENT_MAX_BYTES ?? ATTACHMENT_HARD_LIMIT_BYTES);
  if (
    !Number.isInteger(attachmentMaxBytes) ||
    attachmentMaxBytes < 1 ||
    attachmentMaxBytes > ATTACHMENT_HARD_LIMIT_BYTES
  ) {
    throw new Error(`ATTACHMENT_MAX_BYTES debe ser un entero entre 1 y ${ATTACHMENT_HARD_LIMIT_BYTES}`);
  }
  return {
    port: Number(source.PORT ?? 3000),
    jwtSecret,
    jwtExpiresIn: source.JWT_EXPIRES_IN ?? '1h',
    attachmentsDir: source.ATTACHMENTS_DIR ?? './uploads',
    attachmentMaxBytes,
    appLinkScheme: source.APP_LINK_SCHEME ?? 'cuentasclaras',
  };
}
