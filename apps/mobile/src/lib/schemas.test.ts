import type { Currency } from '../api/types';
import { expenseSchema, groupSchema, inviteSchema, joinSchema, loginSchema, registerSchema } from './schemas';

const currencies: Currency[] = [
  { code: 'ARS', name: 'Peso argentino', symbol: '$', minorUnits: 2 },
  { code: 'JPY', name: 'Yen', symbol: '¥', minorUnits: 0 },
];

/** Mensajes de error por campo de un resultado de safeParse (o {} si es válido). */
const errorsOf = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((result.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));

describe('loginSchema', () => {
  it('acepta credenciales y recorta el email', () => {
    const r = loginSchema.safeParse({ email: '  ana@mail.com ', password: 'x' });
    expect(r.success && r.data.email).toBe('ana@mail.com');
  });
  it('pide email y contraseña', () => {
    expect(errorsOf(loginSchema.safeParse({ email: '', password: '' }))).toEqual({
      email: 'Ingresá tu email.',
      password: 'Ingresá tu contraseña.',
    });
  });
  it('rechaza un email mal formado', () => {
    expect(errorsOf(loginSchema.safeParse({ email: 'ana@', password: 'x' })).email).toBe('El email no es válido.');
  });
});

describe('registerSchema', () => {
  const ok = { displayName: 'Ana', email: 'ana@mail.com', password: '12345678' };
  it('acepta datos válidos', () => expect(registerSchema.safeParse(ok).success).toBe(true));
  it('valida largos como la API (nombre 2-40, contraseña 8-128)', () => {
    expect(errorsOf(registerSchema.safeParse({ ...ok, displayName: ' A ' })).displayName).toMatch(/al menos 2/);
    expect(errorsOf(registerSchema.safeParse({ ...ok, displayName: 'a'.repeat(41) })).displayName).toMatch(/hasta 40/);
    expect(errorsOf(registerSchema.safeParse({ ...ok, password: '1234567' })).password).toMatch(/al menos 8/);
    expect(errorsOf(registerSchema.safeParse({ ...ok, password: 'a'.repeat(129) })).password).toMatch(/demasiado/);
  });
});

describe('groupSchema', () => {
  const ok = { name: 'Viaje', description: '', defaultCurrency: 'ARS' };
  it('acepta datos válidos', () => expect(groupSchema.safeParse(ok).success).toBe(true));
  it('exige nombre y código de moneda ISO', () => {
    expect(errorsOf(groupSchema.safeParse({ ...ok, name: '   ' })).name).toBe('Ingresá un nombre.');
    expect(errorsOf(groupSchema.safeParse({ ...ok, defaultCurrency: 'ar' })).defaultCurrency).toBe('Elegí una moneda.');
  });
});

describe('joinSchema', () => {
  it('acepta el link completo o el token solo', () => {
    expect(joinSchema.safeParse({ link: 'cuentasclaras://join?token=abcdefghij1234' }).success).toBe(true);
    expect(joinSchema.safeParse({ link: 'abcdefghij1234' }).success).toBe(true);
  });
  it('rechaza un código demasiado corto', () => {
    expect(joinSchema.safeParse({ link: 'cuentasclaras://join?token=abc' }).success).toBe(false);
  });
});

describe('inviteSchema', () => {
  it('valida el email', () => {
    expect(inviteSchema.safeParse({ email: 'luis@mail.com' }).success).toBe(true);
    expect(inviteSchema.safeParse({ email: 'luis' }).success).toBe(false);
  });
});

describe('expenseSchema', () => {
  const schema = expenseSchema(currencies);
  const ok = {
    description: 'Cena',
    amount: '1500,50',
    currency: 'ARS',
    paidByUserId: 'u1',
    splitAll: true,
    participantUserIds: ['u1', 'u2'],
    expenseDate: new Date(2026, 11, 1),
  };

  it('acepta un gasto válido', () => expect(schema.safeParse(ok).success).toBe(true));

  it('rechaza montos inválidos según los decimales de la moneda', () => {
    expect(errorsOf(schema.safeParse({ ...ok, amount: '' })).amount).toMatch(/Monto inválido/);
    expect(errorsOf(schema.safeParse({ ...ok, amount: '10.123' })).amount).toMatch(/hasta 2 decimales/);
    expect(errorsOf(schema.safeParse({ ...ok, currency: 'JPY', amount: '10.5' })).amount).toMatch(/hasta 0 decimales/);
  });

  it('exige al menos un participante si no se divide entre todos', () => {
    expect(schema.safeParse({ ...ok, splitAll: false, participantUserIds: ['u1'] }).success).toBe(true);
    expect(errorsOf(schema.safeParse({ ...ok, splitAll: false, participantUserIds: [] })).participantUserIds).toBe(
      'Elegí al menos un participante.',
    );
  });

  it('informa varios errores a la vez (descripción y monto)', () => {
    const errors = errorsOf(schema.safeParse({ ...ok, description: '  ', amount: 'abc' }));
    expect(errors.description).toBe('Ingresá una descripción.');
    expect(errors.amount).toMatch(/Monto inválido/);
  });
});
