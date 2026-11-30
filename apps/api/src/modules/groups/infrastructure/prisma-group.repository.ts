import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { Group, GroupWithMembers, InviteLink } from '../domain/group.entity';
import { GroupRepository } from '../domain/group.repository';
import { AlreadyInvitedError } from '../domain/groups.errors';

const toGroup = (g: Group): Group => ({
  id: g.id,
  name: g.name,
  description: g.description,
  defaultCurrency: g.defaultCurrency,
  createdById: g.createdById,
  createdAt: g.createdAt,
});

const toLink = (l: InviteLink): InviteLink => ({
  id: l.id,
  groupId: l.groupId,
  expiresAt: l.expiresAt,
  revokedAt: l.revokedAt,
  createdAt: l.createdAt,
});

// PATRÓN: Repository (implementación Prisma) de GroupRepository.
@Injectable()
export class PrismaGroupRepository extends GroupRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(input: {
    name: string;
    description: string | null;
    defaultCurrency: string;
    createdById: string;
  }): Promise<Group> {
    const group = await this.prisma.group.create({
      data: { ...input, memberships: { create: { userId: input.createdById } } },
    });
    return toGroup(group);
  }

  async listForUser(userId: string): Promise<Group[]> {
    const groups = await this.prisma.group.findMany({
      where: { memberships: { some: { userId } } },
      orderBy: { createdAt: 'desc' },
    });
    return groups.map(toGroup);
  }

  async findForMember(groupId: string, userId: string): Promise<GroupWithMembers | null> {
    const group = await this.prisma.group.findFirst({
      where: { id: groupId, memberships: { some: { userId } } },
      include: {
        memberships: { include: { user: { select: { displayName: true } } }, orderBy: { createdAt: 'asc' } },
      },
    });
    if (!group) return null;
    return {
      ...toGroup(group),
      members: group.memberships.map((m) => ({ userId: m.userId, displayName: m.user.displayName })),
    };
  }

  async findById(groupId: string): Promise<Group | null> {
    const group = await this.prisma.group.findUnique({ where: { id: groupId } });
    return group ? toGroup(group) : null;
  }

  async addMember(groupId: string, userId: string): Promise<boolean> {
    const result = await this.prisma.groupMembership.createMany({
      data: [{ groupId, userId }],
      skipDuplicates: true,
    });
    return result.count > 0;
  }

  async createInvitation(input: { groupId: string; email: string; invitedById: string }): Promise<void> {
    try {
      await this.prisma.groupInvitation.create({ data: input });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new AlreadyInvitedError();
      throw e;
    }
  }

  async createInviteLink(input: {
    groupId: string;
    createdById: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<InviteLink> {
    return toLink(await this.prisma.inviteLink.create({ data: input }));
  }

  async listInviteLinks(groupId: string): Promise<InviteLink[]> {
    const links = await this.prisma.inviteLink.findMany({ where: { groupId }, orderBy: { createdAt: 'desc' } });
    return links.map(toLink);
  }

  async revokeInviteLink(groupId: string, linkId: string): Promise<boolean> {
    const link = await this.prisma.inviteLink.findFirst({ where: { id: linkId, groupId } });
    if (!link) return false;
    if (!link.revokedAt) {
      await this.prisma.inviteLink.update({ where: { id: linkId }, data: { revokedAt: new Date() } });
    }
    return true;
  }

  async findActiveLinkByHash(tokenHash: string, now: Date): Promise<{ groupId: string } | null> {
    const link = await this.prisma.inviteLink.findFirst({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: now } },
      select: { groupId: true },
    });
    return link;
  }
}
