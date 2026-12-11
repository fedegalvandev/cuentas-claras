// Esquemas de validación de los formularios (zod). Reflejan las reglas de los DTOs de la API (class-validator),
// pero acá sirven para dar el error por campo antes de pedir nada al servidor; la API sigue siendo la que manda.
import { z } from 'zod';
import type { Currency } from '../api/types';
import { extractToken, normalizeAmountInput } from './money';

const email = z.string().trim().min(1, 'Ingresá tu email.').pipe(z.email('El email no es válido.'));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Ingresá tu contraseña.').max(128, 'La contraseña es demasiado larga.'),
});

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(40, 'El nombre puede tener hasta 40 caracteres.'),
  email,
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .max(128, 'La contraseña es demasiado larga.'),
});

export const groupSchema = z.object({
  name: z.string().trim().min(1, 'Ingresá un nombre.').max(120, 'El nombre puede tener hasta 120 caracteres.'),
  description: z.string().trim().max(500, 'La descripción puede tener hasta 500 caracteres.'),
  defaultCurrency: z.string().regex(/^[A-Z]{3}$/, 'Elegí una moneda.'),
});

export const joinSchema = z.object({
  link: z
    .string()
    .refine((v) => extractToken(v).length >= 10, 'Pegá el link o el código completo.')
    .refine((v) => extractToken(v).length <= 200, 'El código es demasiado largo.'),
});

export const inviteSchema = z.object({ email });

/** Depende de las monedas: la cantidad de decimales válidos del monto cambia según la moneda elegida. */
export const expenseSchema = (currencies: Currency[]) =>
  z
    .object({
      description: z
        .string()
        .trim()
        .min(1, 'Ingresá una descripción.')
        .max(200, 'La descripción puede tener hasta 200 caracteres.'),
      amount: z.string(),
      currency: z.string().regex(/^[A-Z]{3}$/, 'Elegí una moneda.'),
      paidByUserId: z.string().min(1, 'Elegí quién pagó.'),
      splitAll: z.boolean(),
      participantUserIds: z.array(z.string()),
      expenseDate: z.date(),
    })
    .superRefine((v, ctx) => {
      if (!normalizeAmountInput(v.amount, v.currency, currencies)) {
        const decimals = currencies.find((c) => c.code === v.currency)?.minorUnits ?? 2;
        ctx.addIssue({
          code: 'custom',
          path: ['amount'],
          message: `Monto inválido. Usá solo números mayores a 0, con hasta ${decimals} decimales.`,
        });
      }
      if (!v.splitAll && v.participantUserIds.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['participantUserIds'], message: 'Elegí al menos un participante.' });
      }
    });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type GroupValues = z.infer<typeof groupSchema>;
export type JoinValues = z.infer<typeof joinSchema>;
export type InviteValues = z.infer<typeof inviteSchema>;
export type ExpenseValues = z.infer<ReturnType<typeof expenseSchema>>;
