// PATRÓN: Ports & Adapters (puerto) - contrato para enviar emails.
// DÓNDE: application; adaptador de dev en infrastructure/console-mailer.adapter.ts.
// POR QUÉ: el envío real (SMTP, SES...) es un borde externo; cambiarlo no toca los listeners.
export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export abstract class MailerPort {
  abstract send(message: MailMessage): Promise<void>;
}
