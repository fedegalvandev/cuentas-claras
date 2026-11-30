import { Injectable, Logger } from '@nestjs/common';
import { MailerPort, MailMessage } from '../application/mailer.port';

// PATRÓN: Ports & Adapters (adaptador) - en dev el "email" se escribe en el log.
@Injectable()
export class ConsoleMailerAdapter extends MailerPort {
  private readonly logger = new Logger('Mailer');

  send(message: MailMessage): Promise<void> {
    this.logger.log(`EMAIL a ${message.to} | ${message.subject} | ${message.text}`);
    return Promise.resolve();
  }
}
