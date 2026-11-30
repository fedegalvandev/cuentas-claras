import { Group, GroupWithMembers, InviteLink } from '../../domain/group.entity';
import { GroupDetailResponseDto, GroupResponseDto, InviteLinkResponseDto } from '../dto/group.dto';

// PATRÓN: DTO + Mapper - entidades de dominio -> DTOs de salida (fechas como ISO string).
export const toGroupDto = (g: Group): GroupResponseDto => ({
  id: g.id,
  name: g.name,
  description: g.description,
  defaultCurrency: g.defaultCurrency,
  createdAt: g.createdAt.toISOString(),
});

export const toGroupDetailDto = (g: GroupWithMembers): GroupDetailResponseDto => ({
  ...toGroupDto(g),
  members: g.members,
});

export const toInviteLinkDto = (l: InviteLink): InviteLinkResponseDto => ({
  id: l.id,
  expiresAt: l.expiresAt.toISOString(),
  revokedAt: l.revokedAt?.toISOString() ?? null,
  createdAt: l.createdAt.toISOString(),
});
