import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { EmailTakenError } from '../domain/auth.errors';
import { User, UserWithHash } from '../domain/user.entity';
import { AcceptedInvitation, UserRepository } from '../domain/user.repository';

// PATRÓN: Repository (implementación Prisma) de UserRepository.
// POR QUÉ: es el único lugar que conoce las tablas users/group_invitations para este caso.
@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findByEmail(email: string): Promise<UserWithHash | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, displayName: true },
    });
  }

  async createAndAcceptInvitations(input: {
    email: string;
    passwordHash: string;
    displayName: string;
  }): Promise<{ user: User; accepted: AcceptedInvitation[] }> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({ data: input });
        const pending = await tx.groupInvitation.findMany({
          where: { email: input.email, acceptedAt: null },
        });
        for (const invitation of pending) {
          await tx.groupMembership.upsert({
            where: { groupId_userId: { groupId: invitation.groupId, userId: created.id } },
            create: { groupId: invitation.groupId, userId: created.id },
            update: {},
          });
          await tx.groupInvitation.update({ where: { id: invitation.id }, data: { acceptedAt: new Date() } });
        }
        return {
          user: { id: created.id, email: created.email, displayName: created.displayName },
          accepted: pending.map((i) => ({ groupId: i.groupId, invitedById: i.invitedById })),
        };
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new EmailTakenError();
      throw e;
    }
  }
}
