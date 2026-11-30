import { IsEmail, IsString, Length, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password!: string;

  // Desvío del enunciado (aprobado): el balance necesita un nombre para mostrar.
  @IsString()
  @Length(2, 40)
  displayName!: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MaxLength(128)
  password!: string;
}

export class UserResponseDto {
  id!: string;
  email!: string;
  displayName!: string;
}

export class AuthResponseDto {
  accessToken!: string;
  user!: UserResponseDto;
}
