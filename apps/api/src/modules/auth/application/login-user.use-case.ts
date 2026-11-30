import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { normalizeEmail } from '../../../shared/domain/email';
import { InvalidCredentialsError } from '../domain/auth.errors';
import { PasswordHasher } from '../domain/password-hasher';
import { User } from '../domain/user.entity';
import { UserRepository } from '../domain/user.repository';

@Injectable()
export class LoginUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly jwt: JwtService,
  ) {}

  async execute(input: { email: string; password: string }): Promise<{ accessToken: string; user: User }> {
    const found = await this.users.findByEmail(normalizeEmail(input.email));
    // Mismo error si no existe el email o si la password no coincide: no revelamos cuál falló.
    if (!found || !(await this.hasher.verify(found.passwordHash, input.password))) {
      throw new InvalidCredentialsError();
    }
    const user: User = { id: found.id, email: found.email, displayName: found.displayName };
    return { accessToken: await this.jwt.signAsync({ sub: user.id, email: user.email }), user };
  }
}
