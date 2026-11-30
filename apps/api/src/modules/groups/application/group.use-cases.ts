import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserRepository } from '../../auth/domain/user.repository';
import { normalizeEmail } from '../../../shared/domain/email';
import { assertSupportedCurrency } from '../../../shared/domain/money';
import { Group, GroupWithMembers, InviteLink } from '../domain/group.entity';
import { GroupRepository } from '../domain/group.repository';
import { AlreadyMemberError, GroupNotFoundError, InviteLinkInvalidError } from '../domain/groups.errors';
import { MemberInvitedEvent } from '../domain/events/member-invited.event';
import { generateInviteToken, hashInviteToken } from '../domain/invite-token';

// Casos de uso de grupos. Se agrupan en un archivo porque cada uno es corto;
// en todos, "no ser miembro" se trata como "grupo inexistente".

@Injectable()
export class CreateGroupUseCase {
  constructor(private readonly groups: GroupRepository) {}
  execute(input: { name: string; description?: string; defaultCurrency: string; userId: string }): Promise<Group> {
    assertSupportedCurrency(input.defaultCurrency);
    return this.groups.create({
      name: input.name.trim(),
      description: input.description?.trim() || null,
      defaultCurrency: input.defaultCurrency,
      createdById: input.userId,
    });
  }
}

@Injectable()
export class ListGroupsUseCase {
  constructor(private readonly groups: GroupRepository) {}
  execute(userId: string): Promise<Group[]> {
    return this.groups.listForUser(userId);
  }
}

@Injectable()
export class GetGroupUseCase {
  constructor(private readonly groups: GroupRepository) {}
  async execute(groupId: string, userId: string): Promise<GroupWithMembers> {
    const group = await this.groups.findForMember(groupId, userId);
    if (!group) throw new GroupNotFoundError();
    return group;
  }
}

@Injectable()
export class InviteMemberUseCase {
  constructor(
    private readonly groups: GroupRepository,
    private readonly users: UserRepository,
    private readonly events: EventEmitter2,
  ) {}

  async execute(input: { groupId: string; userId: string; email: string }): Promise<{ status: 'added' | 'invited' }> {
    const group = await this.groups.findForMember(input.groupId, input.userId);
    if (!group) throw new GroupNotFoundError();

    const email = normalizeEmail(input.email);
    const existing = await this.users.findByEmail(email);
    let status: 'added' | 'invited';
    if (existing) {
      if (!(await this.groups.addMember(group.id, existing.id))) throw new AlreadyMemberError();
      status = 'added';
    } else {
      await this.groups.createInvitation({ groupId: group.id, email, invitedById: input.userId });
      status = 'invited';
    }
    this.events.emit(MemberInvitedEvent.name, new MemberInvitedEvent(group.id, email, input.userId, status));
    return { status };
  }
}

@Injectable()
export class CreateInviteLinkUseCase {
  constructor(private readonly groups: GroupRepository) {}

  async execute(input: {
    groupId: string;
    userId: string;
    expiresInDays: number;
  }): Promise<{ link: InviteLink; token: string }> {
    if (!(await this.groups.findForMember(input.groupId, input.userId))) throw new GroupNotFoundError();
    const token = generateInviteToken();
    const link = await this.groups.createInviteLink({
      groupId: input.groupId,
      createdById: input.userId,
      tokenHash: hashInviteToken(token),
      expiresAt: new Date(Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000),
    });
    return { link, token };
  }
}

@Injectable()
export class ListInviteLinksUseCase {
  constructor(private readonly groups: GroupRepository) {}
  async execute(groupId: string, userId: string): Promise<InviteLink[]> {
    if (!(await this.groups.findForMember(groupId, userId))) throw new GroupNotFoundError();
    return this.groups.listInviteLinks(groupId);
  }
}

@Injectable()
export class RevokeInviteLinkUseCase {
  constructor(private readonly groups: GroupRepository) {}
  async execute(groupId: string, linkId: string, userId: string): Promise<void> {
    if (!(await this.groups.findForMember(groupId, userId))) throw new GroupNotFoundError();
    if (!(await this.groups.revokeInviteLink(groupId, linkId))) throw new GroupNotFoundError();
  }
}

@Injectable()
export class JoinGroupByLinkUseCase {
  constructor(private readonly groups: GroupRepository) {}

  async execute(token: string, userId: string): Promise<Group> {
    const link = await this.groups.findActiveLinkByHash(hashInviteToken(token), new Date());
    if (!link) throw new InviteLinkInvalidError();
    await this.groups.addMember(link.groupId, userId); // idempotente
    const group = await this.groups.findById(link.groupId);
    if (!group) throw new InviteLinkInvalidError();
    return group;
  }
}
