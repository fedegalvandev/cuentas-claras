import { createHash, randomBytes } from 'node:crypto';

/** Token aleatorio de 256 bits, apto para URLs. Se muestra una sola vez. */
export const generateInviteToken = (): string => randomBytes(32).toString('base64url');

/**
 * Solo se guarda el hash. SHA-256 alcanza (y no hace falta argon2) porque el token ya es
 * aleatorio de alta entropía: no se puede adivinar ni atacar con diccionario.
 */
export const hashInviteToken = (token: string): string => createHash('sha256').update(token).digest('hex');
