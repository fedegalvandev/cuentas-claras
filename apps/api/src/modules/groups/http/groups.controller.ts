import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { loadEnv } from '../../../config/env';
import { CurrentUser } from '../../../shared/http/decorators/current-user.decorator';
import { AuthUser, JwtAuthGuard } from '../../../shared/http/guards/jwt-auth.guard';
import {
  CreateGroupUseCase,
  CreateInviteLinkUseCase,
  GetGroupUseCase,
  InviteMemberUseCase,
  JoinGroupByLinkUseCase,
  ListGroupsUseCase,
  ListInviteLinksUseCase,
  RevokeInviteLinkUseCase,
} from '../application/group.use-cases';
import {
  CreateGroupDto,
  CreateInviteLinkDto,
  CreatedInviteLinkResponseDto,
  GroupDetailResponseDto,
  GroupResponseDto,
  InviteByEmailDto,
  InviteLinkResponseDto,
  InviteResultResponseDto,
  JoinGroupDto,
} from './dto/group.dto';
import { toGroupDetailDto, toGroupDto, toInviteLinkDto } from './mappers/group.mapper';

@ApiTags('groups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('groups')
export class GroupsController {
  constructor(
    private readonly createGroup: CreateGroupUseCase,
    private readonly listGroups: ListGroupsUseCase,
    private readonly getGroup: GetGroupUseCase,
    private readonly inviteMember: InviteMemberUseCase,
    private readonly createLink: CreateInviteLinkUseCase,
    private readonly listLinks: ListInviteLinksUseCase,
    private readonly revokeLink: RevokeInviteLinkUseCase,
    private readonly joinByLink: JoinGroupByLinkUseCase,
  ) {}

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() dto: CreateGroupDto): Promise<GroupResponseDto> {
    return toGroupDto(await this.createGroup.execute({ ...dto, userId: user.id }));
  }

  @Get()
  async list(@CurrentUser() user: AuthUser): Promise<GroupResponseDto[]> {
    return (await this.listGroups.execute(user.id)).map(toGroupDto);
  }

  // Va antes de ":id" por claridad; son métodos distintos (POST vs GET) y no chocan.
  @Post('join')
  @HttpCode(200)
  async join(@CurrentUser() user: AuthUser, @Body() dto: JoinGroupDto): Promise<GroupResponseDto> {
    return toGroupDto(await this.joinByLink.execute(dto.token, user.id));
  }

  @Get(':id')
  async get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<GroupDetailResponseDto> {
    return toGroupDetailDto(await this.getGroup.execute(id, user.id));
  }

  @Post(':id/invitations')
  invite(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: InviteByEmailDto,
  ): Promise<InviteResultResponseDto> {
    return this.inviteMember.execute({ groupId: id, userId: user.id, email: dto.email });
  }

  @Post(':id/invite-links')
  async createInviteLink(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateInviteLinkDto,
  ): Promise<CreatedInviteLinkResponseDto> {
    const { link, token } = await this.createLink.execute({
      groupId: id,
      userId: user.id,
      expiresInDays: dto.expiresInDays ?? 7,
    });
    return { ...toInviteLinkDto(link), token, url: `${loadEnv().appLinkScheme}://join?token=${token}` };
  }

  @Get(':id/invite-links')
  async listInviteLinks(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<InviteLinkResponseDto[]> {
    return (await this.listLinks.execute(id, user.id)).map(toInviteLinkDto);
  }

  @Delete(':id/invite-links/:linkId')
  @HttpCode(204)
  async revokeInviteLink(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
  ): Promise<void> {
    await this.revokeLink.execute(id, linkId, user.id);
  }
}
