import { DomainError } from '../../../shared/domain/domain-error';

export class ExpenseNotFoundError extends DomainError {
  constructor() {
    super('EXPENSE_NOT_FOUND', 'Gasto no encontrado');
  }
}
export class AttachmentNotFoundError extends DomainError {
  constructor() {
    super('ATTACHMENT_NOT_FOUND', 'El gasto no tiene adjunto');
  }
}
export class ParticipantNotMemberError extends DomainError {
  constructor() {
    super('PARTICIPANT_NOT_MEMBER', 'Todos los involucrados deben ser miembros del grupo');
  }
}
export class NoParticipantsError extends DomainError {
  constructor() {
    super('NO_PARTICIPANTS', 'Tenés que elegir al menos un participante');
  }
}
export class UnknownSplitModeError extends DomainError {
  constructor(mode: string) {
    super('UNKNOWN_SPLIT_MODE', `Modo de división desconocido: ${mode}`);
  }
}
export class AttachmentTypeNotAllowedError extends DomainError {
  constructor() {
    super('ATTACHMENT_TYPE_NOT_ALLOWED', 'Solo se permiten archivos jpg, png o pdf');
  }
}
export class AttachmentTooLargeError extends DomainError {
  constructor() {
    super('ATTACHMENT_TOO_LARGE', 'El archivo supera el máximo de 5 MB');
  }
}
