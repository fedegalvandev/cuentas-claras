import { User, UserWithHash } from './user.entity';

export interface AcceptedInvitation {
  groupId: string;
  invitedById: string;
}

// PATRÓN: Repository - interfaz de acceso a usuarios, sin saber nada de Prisma.
// DÓNDE: domain; la implementación es infrastructure/prisma-user.repository.ts.
// POR QUÉ: los casos de uso dependen de esta abstracción; los tests pueden usar una versión en memoria.
// (clase abstracta en vez de `interface` para que Nest pueda usarla como token de inyección)
export abstract class UserRepository {
  abstract findByEmail(email: string): Promise<UserWithHash | null>;
  abstract findById(id: string): Promise<User | null>;
  /**
   * Crea el usuario y, en la MISMA transacción, convierte en membresías las invitaciones
   * pendientes para ese email. Lanza EmailTakenError si el email ya existe.
   */
  abstract createAndAcceptInvitations(input: {
    email: string;
    passwordHash: string;
    displayName: string;
  }): Promise<{ user: User; accepted: AcceptedInvitation[] }>;
}
