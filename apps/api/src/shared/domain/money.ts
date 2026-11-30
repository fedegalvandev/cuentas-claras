import { DomainError } from './domain-error';
import { isSupportedCurrency, minorUnitsOf } from './currency';

export class InvalidAmountError extends DomainError {
  constructor(message = 'Monto inválido') {
    super('INVALID_AMOUNT', message);
  }
}

export class UnsupportedCurrencyError extends DomainError {
  constructor(code: string) {
    super('UNSUPPORTED_CURRENCY', `Moneda no soportada: ${code}`);
  }
}

export function assertSupportedCurrency(code: string): void {
  if (!isSupportedCurrency(code)) throw new UnsupportedCurrencyError(code);
}

/**
 * "1500.50" + "ARS" -> 150050n. Sin Number ni parseFloat: trabaja sobre el string,
 * así no hay errores de punto flotante.
 */
export function parseAmount(input: string, currency: string): bigint {
  assertSupportedCurrency(currency);
  if (!/^\d+(\.\d+)?$/.test(input)) throw new InvalidAmountError('Formato de monto inválido (ej: 1500.50)');
  const decimals = minorUnitsOf(currency);
  const [whole, fraction = ''] = input.split('.');
  if (fraction.length > decimals) {
    throw new InvalidAmountError(`${currency} admite como máximo ${decimals} decimales`);
  }
  const minor = BigInt(whole + fraction.padEnd(decimals, '0'));
  if (minor <= 0n) throw new InvalidAmountError('El monto debe ser mayor a cero');
  if (minor > BigInt(Number.MAX_SAFE_INTEGER)) throw new InvalidAmountError('Monto demasiado grande');
  return minor;
}
