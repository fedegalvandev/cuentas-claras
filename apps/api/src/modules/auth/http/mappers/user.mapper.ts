import { User } from '../../domain/user.entity';
import { UserResponseDto } from '../dto/auth.dto';

// PATRÓN: DTO + Mapper - entidad de dominio -> DTO de salida (nunca se expone passwordHash).
export const toUserDto = (u: User): UserResponseDto => ({
  id: u.id,
  email: u.email,
  displayName: u.displayName,
});
