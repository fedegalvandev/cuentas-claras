import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import {
  CreateGroupUseCase,
  CreateInviteLinkUseCase,
  GetGroupUseCase,
  InviteMemberUseCase,
  JoinGroupByLinkUseCase,
  ListGroupsUseCase,
  ListInviteLinksUseCase,
  RevokeInviteLinkUseCase,
} from './application/group.use-cases';
import { GroupRepository } from './domain/group.repository';
import { GroupsController } from './http/groups.controller';
import { PrismaGroupRepository } from './infrastructure/prisma-group.repository';

@Module({
  imports: [AuthModule],
  controllers: [GroupsController],
  providers: [
    CreateGroupUseCase,
    ListGroupsUseCase,
    GetGroupUseCase,
    InviteMemberUseCase,
    CreateInviteLinkUseCase,
    ListInviteLinksUseCase,
    RevokeInviteLinkUseCase,
    JoinGroupByLinkUseCase,
    { provide: GroupRepository, useClass: PrismaGroupRepository },
  ],
  exports: [GroupRepository],
})
export class GroupsModule {}
