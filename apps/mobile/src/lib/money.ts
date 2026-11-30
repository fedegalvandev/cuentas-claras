import type { Currency, CurrencyBalance } from '../api/types';

/** 150050 + ARS -> "1.500,50 ARS". Solo para mostrar: los cálculos siempre son con enteros. */
export function formatMoney(minor: number, code: string, currencies: Currency[]): string {
  const digits = currencies.find((c) => c.code === code)?.minorUnits ?? 2;
  const n = new Intl.NumberFormat('es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${n.format(minor / 10 ** digits)} ${code}`;
}

/** Acepta "1500,5" o "1500.50" y devuelve el string decimal que espera la API, o null si es inválido. */
export function normalizeAmountInput(raw: string, code: string, currencies: Currency[]): string | null {
  const digits = currencies.find((c) => c.code === code)?.minorUnits ?? 2;
  const value = raw.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(value)) return null;
  const decimals = value.split('.')[1]?.length ?? 0;
  if (decimals > digits || Number(value) <= 0) return null;
  return value;
}

const joinNatural = (parts: string[]): string =>
  parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;

/**
 * Mensaje del balance para el usuario logueado, en una moneda:
 *  "Te deben 1.500,00 ARS de Ana y 800,00 ARS de Luis" / "Debés 2.000,00 USD a Pedro" / "Estás al día en ARS".
 */
export function balanceMessage(b: CurrencyBalance, myId: string, currencies: Currency[]): string {
  const incoming = b.settlements.filter((s) => s.toUserId === myId);
  const outgoing = b.settlements.filter((s) => s.fromUserId === myId);
  if (incoming.length > 0) {
    return `Te deben ${joinNatural(incoming.map((s) => `${formatMoney(s.amountMinor, b.currency, currencies)} de ${s.fromName}`))}`;
  }
  if (outgoing.length > 0) {
    return `Debés ${joinNatural(outgoing.map((s) => `${formatMoney(s.amountMinor, b.currency, currencies)} a ${s.toName}`))}`;
  }
  return `Estás al día en ${b.currency}`;
}

/** Fecha local del celular como YYYY-MM-DD (toISOString daría la fecha UTC y podría correrse un día). */
export function toDateString(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Acepta el link completo (cuentasclaras://join?token=…) o solo el token. */
export const extractToken = (input: string): string => {
  const match = input.match(/token=([A-Za-z0-9_-]+)/);
  return (match ? match[1] : input).trim();
};

