import { ExpenseForBalance } from '../../balances/domain/balance-calculator';
import { AttachmentMeta, Expense, NewExpense } from './expense.entity';

// PATRÓN: Repository - acceso a gastos, participantes y metadatos de adjuntos, sin Prisma.
// DÓNDE: domain; implementación en infrastructure/prisma-expense.repository.ts.
export abstract class ExpenseRepository {
  /** Gasto + participantes en una sola transacción. */
  abstract create(expense: NewExpense): Promise<Expense>;
  abstract list(groupId: string, limit: number, offset: number): Promise<{ items: Expense[]; total: number }>;
  abstract findById(groupId: string, expenseId: string): Promise<Expense | null>;
  /** Datos mínimos de todos los gastos del grupo para calcular balances. */
  abstract listForBalance(groupId: string): Promise<ExpenseForBalance[]>;
  /** Crea o reemplaza el adjunto; devuelve el storageKey anterior (si había) para borrarlo. */
  abstract upsertAttachment(expenseId: string, meta: Omit<AttachmentMeta, 'id'>): Promise<string | null>;
}
