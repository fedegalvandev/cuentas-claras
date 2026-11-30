import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomUUID } from 'node:crypto';
import { assertSupportedCurrency, parseAmount } from '../../../shared/domain/money';
import { AttachmentStoragePort } from '../../attachments/application/attachment-storage.port';
import { GroupRepository } from '../../groups/domain/group.repository';
import { GroupNotFoundError } from '../../groups/domain/groups.errors';
import { GroupWithMembers } from '../../groups/domain/group.entity';
import { AttachmentMeta, Expense } from '../domain/expense.entity';
import { ExpenseRepository } from '../domain/expense.repository';
import {
  AttachmentNotFoundError,
  AttachmentTooLargeError,
  AttachmentTypeNotAllowedError,
  ExpenseNotFoundError,
  ParticipantNotMemberError,
} from '../domain/expenses.errors';
import { ExpenseCreatedEvent } from '../domain/events/expense-created.event';
import { SplitStrategyFactory } from '../domain/split-strategy.factory';
import { loadEnv } from '../../../config/env';
import { detectAttachmentType } from '../domain/attachment-rules';

// Autorización común: solo miembros operan sobre un grupo; si no, es "grupo inexistente".
async function requireMember(groups: GroupRepository, groupId: string, userId: string): Promise<GroupWithMembers> {
  const group = await groups.findForMember(groupId, userId);
  if (!group) throw new GroupNotFoundError();
  return group;
}

const todayUtc = (): string => new Date().toISOString().slice(0, 10);

@Injectable()
export class CreateExpenseUseCase {
  constructor(
    private readonly groups: GroupRepository,
    private readonly expenses: ExpenseRepository,
    private readonly events: EventEmitter2,
  ) {}

  async execute(input: {
    groupId: string;
    userId: string;
    description: string;
    amount: string;
    currency: string;
    paidByUserId: string;
    splitMode: string;
    participantUserIds?: string[];
    expenseDate?: string;
  }): Promise<Expense> {
    const group = await requireMember(this.groups, input.groupId, input.userId);
    const memberIds = group.members.map((m) => m.userId);

    assertSupportedCurrency(input.currency);
    const amountMinor = parseAmount(input.amount, input.currency);
    if (!memberIds.includes(input.paidByUserId)) throw new ParticipantNotMemberError();

    const shares = SplitStrategyFactory.create(input.splitMode).split({
      totalMinor: amountMinor,
      groupMemberIds: memberIds,
      selectedUserIds: input.participantUserIds,
    });

    const expense = await this.expenses.create({
      groupId: group.id,
      description: input.description.trim(),
      amountMinor,
      currency: input.currency,
      paidById: input.paidByUserId,
      createdById: input.userId,
      expenseDate: input.expenseDate ?? todayUtc(),
      shares,
    });

    // Se emite DESPUÉS de guardar: un listener que falle no revierte el gasto.
    this.events.emit(
      ExpenseCreatedEvent.name,
      new ExpenseCreatedEvent(expense.id, group.id, input.userId, expense.description, amountMinor, input.currency),
    );
    return expense;
  }
}

@Injectable()
export class ListExpensesUseCase {
  constructor(
    private readonly groups: GroupRepository,
    private readonly expenses: ExpenseRepository,
  ) {}
  async execute(
    groupId: string,
    userId: string,
    limit: number,
    offset: number,
  ): Promise<{ items: Expense[]; total: number }> {
    await requireMember(this.groups, groupId, userId);
    return this.expenses.list(groupId, limit, offset);
  }
}

@Injectable()
export class GetExpenseUseCase {
  constructor(
    private readonly groups: GroupRepository,
    private readonly expenses: ExpenseRepository,
  ) {}
  async execute(groupId: string, expenseId: string, userId: string): Promise<Expense> {
    await requireMember(this.groups, groupId, userId);
    const expense = await this.expenses.findById(groupId, expenseId);
    if (!expense) throw new ExpenseNotFoundError();
    return expense;
  }
}

@Injectable()
export class UploadAttachmentUseCase {
  private readonly logger = new Logger(UploadAttachmentUseCase.name);

  constructor(
    private readonly groups: GroupRepository,
    private readonly expenses: ExpenseRepository,
    private readonly storage: AttachmentStoragePort,
  ) {}

  async execute(input: {
    groupId: string;
    expenseId: string;
    userId: string;
    file: { buffer: Buffer; originalname: string };
  }): Promise<AttachmentMeta> {
    await requireMember(this.groups, input.groupId, input.userId);
    if (!(await this.expenses.findById(input.groupId, input.expenseId))) throw new ExpenseNotFoundError();

    const { buffer } = input.file;
    if (buffer.length > loadEnv().attachmentMaxBytes) throw new AttachmentTooLargeError();
    const type = detectAttachmentType(buffer);
    if (!type) throw new AttachmentTypeNotAllowedError();

    const meta = {
      storageKey: `${randomUUID()}${type.ext}`, // nombre generado por el servidor, nunca el del usuario
      originalFilename: input.file.originalname.slice(0, 255),
      mimeType: type.mime,
      sizeBytes: buffer.length,
    };
    await this.storage.save(meta.storageKey, buffer);
    let previousKey: string | null;
    try {
      previousKey = await this.expenses.upsertAttachment(input.expenseId, meta);
    } catch (e) {
      await this.storage.delete(meta.storageKey); // no dejar un archivo huérfano
      throw e;
    }
    // PUT reemplaza: se borra el archivo anterior (si falla, solo se loguea).
    if (previousKey) await this.storage.delete(previousKey).catch((err) => this.logger.warn(String(err)));

    const saved = await this.expenses.findById(input.groupId, input.expenseId);
    return saved!.attachment!;
  }
}

@Injectable()
export class GetAttachmentUseCase {
  constructor(
    private readonly groups: GroupRepository,
    private readonly expenses: ExpenseRepository,
    private readonly storage: AttachmentStoragePort,
  ) {}

  /** Solo miembros del grupo pueden descargar el adjunto. */
  async execute(groupId: string, expenseId: string, userId: string): Promise<{ meta: AttachmentMeta; data: Buffer }> {
    await requireMember(this.groups, groupId, userId);
    const expense = await this.expenses.findById(groupId, expenseId);
    if (!expense) throw new ExpenseNotFoundError();
    if (!expense.attachment) throw new AttachmentNotFoundError();
    return { meta: expense.attachment, data: await this.storage.read(expense.attachment.storageKey) };
  }
}
