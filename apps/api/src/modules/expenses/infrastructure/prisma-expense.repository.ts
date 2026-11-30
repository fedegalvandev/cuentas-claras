import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { ExpenseForBalance } from '../../balances/domain/balance-calculator';
import { AttachmentMeta, Expense, NewExpense } from '../domain/expense.entity';
import { ExpenseRepository } from '../domain/expense.repository';

const include = {
  paidBy: { select: { id: true, displayName: true } },
  participants: { include: { user: { select: { displayName: true } } }, orderBy: { userId: 'asc' as const } },
  attachment: true,
} satisfies Prisma.ExpenseInclude;

type Row = Prisma.ExpenseGetPayload<{ include: typeof include }>;

// Mapper fila Prisma -> entidad de dominio (Date de @db.Date -> 'YYYY-MM-DD').
const toExpense = (r: Row): Expense => ({
  id: r.id,
  groupId: r.groupId,
  description: r.description,
  amountMinor: r.amountMinor,
  currency: r.currency,
  paidBy: { userId: r.paidBy.id, displayName: r.paidBy.displayName },
  createdById: r.createdById,
  expenseDate: r.expenseDate.toISOString().slice(0, 10),
  createdAt: r.createdAt,
  participants: r.participants.map((p) => ({
    userId: p.userId,
    displayName: p.user.displayName,
    shareMinor: p.shareMinor,
  })),
  attachment: r.attachment
    ? {
        id: r.attachment.id,
        storageKey: r.attachment.storageKey,
        originalFilename: r.attachment.originalFilename,
        mimeType: r.attachment.mimeType,
        sizeBytes: r.attachment.sizeBytes,
      }
    : null,
});

// PATRÓN: Repository (implementación Prisma) de ExpenseRepository.
@Injectable()
export class PrismaExpenseRepository extends ExpenseRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async create(e: NewExpense): Promise<Expense> {
    const row = await this.prisma.expense.create({
      data: {
        groupId: e.groupId,
        description: e.description,
        amountMinor: e.amountMinor,
        currency: e.currency,
        paidById: e.paidById,
        createdById: e.createdById,
        expenseDate: new Date(`${e.expenseDate}T00:00:00.000Z`),
        // Escritura anidada: gasto y participantes van en una sola transacción.
        participants: { create: e.shares.map((s) => ({ userId: s.userId, shareMinor: s.shareMinor })) },
      },
      include,
    });
    return toExpense(row);
  }

  async list(groupId: string, limit: number, offset: number): Promise<{ items: Expense[]; total: number }> {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.expense.findMany({
        where: { groupId },
        include,
        orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
        take: limit,
        skip: offset,
      }),
      this.prisma.expense.count({ where: { groupId } }),
    ]);
    return { items: rows.map(toExpense), total };
  }

  async findById(groupId: string, expenseId: string): Promise<Expense | null> {
    const row = await this.prisma.expense.findFirst({ where: { id: expenseId, groupId }, include });
    return row ? toExpense(row) : null;
  }

  async listForBalance(groupId: string): Promise<ExpenseForBalance[]> {
    return this.prisma.expense.findMany({
      where: { groupId },
      select: {
        currency: true,
        paidById: true,
        amountMinor: true,
        participants: { select: { userId: true, shareMinor: true } },
      },
    });
  }

  async upsertAttachment(expenseId: string, meta: Omit<AttachmentMeta, 'id'>): Promise<string | null> {
    return this.prisma.$transaction(async (tx) => {
      const previous = await tx.expenseAttachment.findUnique({ where: { expenseId } });
      await tx.expenseAttachment.upsert({
        where: { expenseId },
        create: { expenseId, ...meta },
        update: meta,
      });
      return previous?.storageKey ?? null;
    });
  }
}
