import { DomainError } from '../../../shared/domain/domain-error';

export class GroupNotFoundError extends DomainError {
  constructor() {
    super('GROUP_NOT_FOUND', 'Grupo no encontrado');
  }
}
export class AlreadyMemberError extends DomainError {
  constructor() {
    super('ALREADY_MEMBER', 'Esa persona ya es miembro del grupo');
  }
}
export class AlreadyInvitedError extends DomainError {
  constructor() {
    super('ALREADY_INVITED', 'Ya hay una invitación pendiente para ese email');
  }
}
export class InviteLinkInvalidError extends DomainError {
  constructor() {
    super('INVITE_LINK_INVALID', 'El link de invitación no es válido, venció o fue revocado');
  }
}
