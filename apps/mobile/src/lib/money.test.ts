import type { Currency, CurrencyBalance } from '../api/types';
import { balanceMessage, extractToken, formatDate, formatMoney, normalizeAmountInput, toDateString } from './money';

const currencies: Currency[] = [
  { code: 'ARS', name: 'Peso argentino', symbol: '$', minorUnits: 2 },
  { code: 'USD', name: 'Dólar estadounidense', symbol: 'US$', minorUnits: 2 },
  { code: 'JPY', name: 'Yen', symbol: '¥', minorUnits: 0 },
];

describe('normalizeAmountInput', () => {
  it.each([
    ['1500', 'ARS', '1500'],
    ['1500.50', 'ARS', '1500.50'],
    ['1500,5', 'ARS', '1500.5'], // coma decimal (teclado es-AR) -> punto, lo que espera la API
    ['  20 ', 'USD', '20'],
    ['0.01', 'ARS', '0.01'],
    ['500', 'JPY', '500'],
  ])('acepta %s en %s', (raw, code, expected) => {
    expect(normalizeAmountInput(raw, code, currencies)).toBe(expected);
  });

  it.each([
    ['', 'ARS'],
    ['abc', 'ARS'],
    ['0', 'ARS'],
    ['0.00', 'ARS'],
    ['-5', 'ARS'],
    ['10.123', 'ARS'], // más decimales que la moneda
    ['10.5', 'JPY'], // el yen no tiene decimales
    ['1,500.50', 'ARS'], // separador de miles: ambiguo, se rechaza
    ['1e3', 'ARS'],
  ])('rechaza %j en %s', (raw, code) => {
    expect(normalizeAmountInput(raw, code, currencies)).toBeNull();
  });

  it('usa 2 decimales si la moneda no está en la lista (todavía cargando)', () => {
    expect(normalizeAmountInput('10.55', 'ARS', [])).toBe('10.55');
    expect(normalizeAmountInput('10.555', 'ARS', [])).toBeNull();
  });
});

describe('formatMoney', () => {
  // Intl en Node/Hermes puede usar espacios no separables: se normalizan para comparar.
  const norm = (s: string) => s.replace(/\s/g, ' ');

  it('formatea unidades mínimas con la moneda', () => {
    expect(norm(formatMoney(150050, 'ARS', currencies))).toBe('1.500,50 ARS');
  });
  it('respeta monedas sin decimales', () => {
    expect(norm(formatMoney(500, 'JPY', currencies))).toBe('500 JPY');
  });
});

describe('balanceMessage', () => {
  const me = 'me';
  const base: CurrencyBalance = { currency: 'ARS', members: [], settlements: [] };
  const s = (fromUserId: string, fromName: string, toUserId: string, toName: string, amountMinor: number) => ({
    fromUserId,
    fromName,
    toUserId,
    toName,
    amountMinor,
  });

  it('te deben', () => {
    const b = { ...base, settlements: [s('ana', 'Ana', me, 'Yo', 150000), s('luis', 'Luis', me, 'Yo', 80000)] };
    expect(balanceMessage(b, me, currencies)).toMatch(/^Te deben .*1\.500,00 ARS de Ana y .*800,00 ARS de Luis$/);
  });
  it('debés', () => {
    const b = { ...base, currency: 'USD', settlements: [s(me, 'Yo', 'pedro', 'Pedro', 200000)] };
    expect(balanceMessage(b, me, currencies)).toMatch(/^Debés .*2\.000,00 USD a Pedro$/);
  });
  it('al día', () => {
    expect(balanceMessage(base, me, currencies)).toBe('Estás al día en ARS');
  });
  it('ignora liquidaciones entre otros miembros', () => {
    const b = { ...base, settlements: [s('ana', 'Ana', 'luis', 'Luis', 100)] };
    expect(balanceMessage(b, me, currencies)).toBe('Estás al día en ARS');
  });
});

describe('fechas', () => {
  it('toDateString usa la fecha local, no la UTC', () => {
    // 23:30 locales del 31/12: en UTC ya sería otro día en husos al oeste; la fecha local no se corre.
    expect(toDateString(new Date(2026, 11, 31, 23, 30))).toBe('2026-12-31');
    expect(toDateString(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05');
  });
  it('formatDate invierte YYYY-MM-DD a DD/MM/YYYY', () => {
    expect(formatDate('2026-01-05')).toBe('05/01/2026');
  });
});

describe('extractToken', () => {
  it('saca el token de un deep link', () => {
    expect(extractToken('cuentasclaras://join?token=abc_DEF-123')).toBe('abc_DEF-123');
  });
  it('acepta el token solo y recorta espacios', () => {
    expect(extractToken('  abc_DEF-1234567  ')).toBe('abc_DEF-1234567');
  });
});
