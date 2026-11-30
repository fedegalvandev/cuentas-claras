import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { JwtService } from '@nestjs/jwt';
import { normalizeEmail } from '../../../shared/domain/email';
import { MemberInvitedEvent } from '../../groups/domain/events/member-invited.event';
import { EmailTakenError } from '../domain/auth.errors';
import { PasswordHasher } from '../domain/password-hasher';
import { User } from '../domain/user.entity';
import { UserRepository } from '../domain/user.repository';

// Caso de uso: registro. Si el email tenía invitaciones pendientes, quedan convertidas en membresías.
@Injectable()
export class RegisterUserUseCase {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly jwt: JwtService,
    private readonly events: EventEmitter2,
  ) {}

  async execute(input: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<{ accessToken: string; user: User }> {
    const email = normalizeEmail(input.email);
    if (await this.users.findByEmail(email)) throw new EmailTakenError();

    const passwordHash = await this.hasher.hash(input.password);
    const { user, accepted } = await this.users.createAndAcceptInvitations({
      email,
      passwordHash,
      displayName: input.displayName.trim(),
    });

    for (const a of accepted) {
      this.events.emit(
        MemberInvitedEvent.name,
        new MemberInvitedEvent(a.groupId, email, a.invitedById, 'accepted'),
      );
    }
    return { accessToken: await this.jwt.signAsync({ sub: user.id, email: user.email }), user };
  }
}
