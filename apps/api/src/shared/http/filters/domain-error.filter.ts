import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from '../../domain/domain-error';

// PATRÓN: Typed domain errors + filtro global - traduce DomainError -> respuesta HTTP.
// DÓNDE: shared/http/filters; se registra en app.setup.ts.
// POR QUÉ: concentra el mapeo código -> status en un solo lugar y deja al dominio sin HTTP.
const STATUS_BY_CODE: Record<string, number> = {
  INVALID_CREDENTIALS: 401,
  EMAIL_TAKEN: 409,
  GROUP_NOT_FOUND: 404,
  EXPENSE_NOT_FOUND: 404,
  ATTACHMENT_NOT_FOUND: 404,
  ALREADY_MEMBER: 409,
  ALREADY_INVITED: 409,
  INVITE_LINK_INVALID: 400,
  INVALID_AMOUNT: 422,
  UNSUPPORTED_CURRENCY: 422,
  PARTICIPANT_NOT_MEMBER: 422,
  NO_PARTICIPANTS: 422,
  UNKNOWN_SPLIT_MODE: 422,
  ATTACHMENT_TYPE_NOT_ALLOWED: 415,
  ATTACHMENT_TOO_LARGE: 413,
};

@Catch(DomainError)
export class DomainErrorFilter implements ExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost): void {
    const statusCode = STATUS_BY_CODE[error.code] ?? 400;
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(statusCode)
      .json({ statusCode, code: error.code, message: error.message });
  }
}
