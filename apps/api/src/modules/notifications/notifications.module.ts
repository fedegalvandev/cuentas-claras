import { Module } from '@nestjs/common';
import { MailerPort } from './application/mailer.port';
import { NotificationListeners } from './application/notification.listeners';
import { ConsoleMailerAdapter } from './infrastructure/console-mailer.adapter';

@Module({
  providers: [NotificationListeners, { provide: MailerPort, useClass: ConsoleMailerAdapter }],
})
export class NotificationsModule {}
