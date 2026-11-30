import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ExpenseCreatedEvent } from '../../expenses/domain/events/expense-created.event';
import { MemberInvitedEvent } from '../../groups/domain/events/member-invited.event';
import { MailerPort } from './mailer.port';

// PATRÓN: Domain Events (listeners) - reaccionan a hechos del dominio sin acoplarse a los casos de uso.
// Si un listener falla, no revierte la operación original: solo se loguea.
@Injectable()
export class NotificationListeners {
  private readonly logger = new Logger('Notifications');

  constructor(private readonly mailer: MailerPort) {}

  @OnEvent(ExpenseCreatedEvent.name)
  onExpenseCreated(e: ExpenseCreatedEvent): void {
    this.logger.log(
      `Gasto ${e.expenseId} creado en grupo ${e.groupId}: "${e.description}" (${e.amountMinor} ${e.currency} minor)`,
    );
  }

  @OnEvent(MemberInvitedEvent.name)
  async onMemberInvited(e: MemberInvitedEvent): Promise<void> {
    const text: Record<MemberInvitedEvent['status'], string> = {
      added: 'Te agregaron a un grupo en Cuentas Claras.',
      invited: 'Te invitaron a un grupo en Cuentas Claras. Registrate con este email para unirte.',
      accepted: 'Te sumaste al grupo al que te habían invitado.',
    };
    try {
      await this.mailer.send({ to: e.email, subject: 'Cuentas Claras: grupo', text: text[e.status] });
    } catch (err) {
      this.logger.error(`No se pudo enviar el email a ${e.email}`, err as Error);
    }
  }
}
