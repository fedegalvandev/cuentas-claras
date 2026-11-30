import { AttachmentMeta, Expense } from '../../domain/expense.entity';
import { AttachmentResponseDto, ExpenseResponseDto } from '../dto/expense.dto';

// PATRÓN: DTO + Mapper - entidad de dominio (bigint) -> DTO de salida (number).
// Es seguro: parseAmount rechaza montos > Number.MAX_SAFE_INTEGER y las partes nunca superan el total.
export const toAttachmentDto = (a: AttachmentMeta): AttachmentResponseDto => ({
  id: a.id,
  originalFilename: a.originalFilename,
  mimeType: a.mimeType,
  sizeBytes: a.sizeBytes,
});

export const toExpenseDto = (e: Expense): ExpenseResponseDto => ({
  id: e.id,
  groupId: e.groupId,
  description: e.description,
  amountMinor: Number(e.amountMinor),
  currency: e.currency,
  paidBy: e.paidBy,
  expenseDate: e.expenseDate,
  createdAt: e.createdAt.toISOString(),
  participants: e.participants.map((p) => ({ ...p, shareMinor: Number(p.shareMinor) })),
  attachment: e.attachment ? toAttachmentDto(e.attachment) : null,
});
