import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { loadEnv } from '../../config/env';
import { LoginUserUseCase } from './application/login-user.use-case';
import { RegisterUserUseCase } from './application/register-user.use-case';
import { PasswordHasher } from './domain/password-hasher';
import { UserRepository } from './domain/user.repository';
import { AuthController } from './http/auth.controller';
import { Argon2PasswordHasher } from './infrastructure/argon2-password-hasher';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';

@Module({
  imports: [
    // global: así JwtAuthGuard (que usa JwtService) funciona en cualquier módulo.
    JwtModule.registerAsync({
      global: true,
      useFactory: () => {
        const env = loadEnv();
        return { secret: env.jwtSecret, signOptions: { expiresIn: env.jwtExpiresIn as never } };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    RegisterUserUseCase,
    LoginUserUseCase,
    { provide: UserRepository, useClass: PrismaUserRepository },
    { provide: PasswordHasher, useClass: Argon2PasswordHasher },
  ],
  exports: [UserRepository],
})
export class AuthModule {}
