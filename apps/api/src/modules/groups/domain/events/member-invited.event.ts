// PATRÓN: Domain Event - hecho ocurrido: alguien fue sumado o invitado a un grupo.
// DÓNDE: lo emiten InviteMemberUseCase y RegisterUserUseCase; lo escucha notifications/.
// POR QUÉ: el caso de uso no necesita saber qué se hace después (log, email, push...).
export type MemberInvitedStatus = 'added' | 'invited' | 'accepted';

export class MemberInvitedEvent {
  constructor(
    public readonly groupId: string,
    public readonly email: string,
    public readonly invitedByUserId: string,
    public readonly status: MemberInvitedStatus,
  ) {}
}
