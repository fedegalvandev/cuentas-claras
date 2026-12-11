import { Type } from 'class-transformer';
import { IsEmail, IsInt, IsOptional, IsString, Length, Matches, Max, MaxLength, Min } from 'class-validator';

export class CreateGroupDto {
  @IsString()
  @Length(1, 120)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @Matches(/^[A-Z]{3}$/, { message: 'defaultCurrency debe ser un código ISO 4217 (ej: ARS)' })
  defaultCurrency!: string;
}

export class InviteByEmailDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export class CreateInviteLinkDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  expiresInDays?: number;
}

export class JoinGroupDto {
  @IsString()
  @Length(10, 200)
  token!: string;
}

export class GroupResponseDto {
  id!: string;
  name!: string;
  description!: string | null;
  defaultCurrency!: string;
  createdAt!: string;
}

export class GroupDetailResponseDto extends GroupResponseDto {
  members!: { userId: string; displayName: string }[];
}

export class InviteLinkResponseDto {
  id!: string;
  expiresAt!: string;
  revokedAt!: string | null;
  createdAt!: string;
}

export class CreatedInviteLinkResponseDto extends InviteLinkResponseDto {
  /** Token en claro: se muestra solo al crear el link. */
  token!: string;
  url!: string;
}

export class InviteResultResponseDto {
  /** `added`: ya tenía cuenta y quedó como miembro. `invited`: invitación pendiente hasta que se registre. */
  status!: 'added' | 'invited';
}
