import { Group, GroupWithMembers, InviteLink } from './group.entity';

// PATRÓN: Repository - acceso a grupos, membresías, invitaciones y links, sin Prisma.
// DÓNDE: domain; implementación en infrastructure/prisma-group.repository.ts.
// POR QUÉ: aísla la persistencia; los casos de uso solo hablan en términos del dominio.
export abstract class GroupRepository {
  /** Crea el grupo y deja al creador como primer miembro (misma transacción). */
  abstract create(input: {
    name: string;
    description: string | null;
    defaultCurrency: string;
    createdById: string;
  }): Promise<Group>;
  abstract listForUser(userId: string): Promise<Group[]>;
  /** null si el grupo no existe O el usuario no es miembro (no revelamos que existe). */
  abstract findForMember(groupId: string, userId: string): Promise<GroupWithMembers | null>;
  abstract findById(groupId: string): Promise<Group | null>;
  /** Idempotente: devuelve false si ya era miembro. */
  abstract addMember(groupId: string, userId: string): Promise<boolean>;
  /** Lanza AlreadyInvitedError si ya existe (group, email). */
  abstract createInvitation(input: { groupId: string; email: string; invitedById: string }): Promise<void>;
  abstract createInviteLink(input: {
    groupId: string;
    createdById: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<InviteLink>;
  abstract listInviteLinks(groupId: string): Promise<InviteLink[]>;
  /** false si el link no existe en ese grupo. */
  abstract revokeInviteLink(groupId: string, linkId: string): Promise<boolean>;
  /** Link vigente (no revocado, no vencido) o null. */
  abstract findActiveLinkByHash(tokenHash: string, now: Date): Promise<{ groupId: string } | null>;
}
