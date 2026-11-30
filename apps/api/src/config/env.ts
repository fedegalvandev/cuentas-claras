// Lectura y validación de variables de entorno al arrancar: falla rápido si falta algo.
export interface Env {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  attachmentsDir: string;
  appLinkScheme: string;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  if (!source.DATABASE_URL) throw new Error('Falta DATABASE_URL');
  const jwtSecret = source.JWT_SECRET ?? '';
  if (jwtSecret.length < 16) throw new Error('JWT_SECRET debe tener al menos 16 caracteres');
  return {
    port: Number(source.PORT ?? 3000),
    jwtSecret,
    jwtExpiresIn: source.JWT_EXPIRES_IN ?? '1h',
    attachmentsDir: source.ATTACHMENTS_DIR ?? './uploads',
    appLinkScheme: source.APP_LINK_SCHEME ?? 'cuentasclaras',
  };
}
