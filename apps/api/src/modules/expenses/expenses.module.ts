import { Module } from '@nestjs/common';
import { AttachmentsModule } from '../attachments/attachments.module';
import { AuthModule } from '../auth/auth.module';
import { GroupsModule } from '../groups/groups.module';
import {
  CreateExpenseUseCase,
  GetAttachmentUseCase,
  GetExpenseUseCase,
  ListExpensesUseCase,
  UploadAttachmentUseCase,
} from './application/expense.use-cases';
import { ExpenseRepository } from './domain/expense.repository';
import { ExpensesController } from './http/expenses.controller';
import { PrismaExpenseRepository } from './infrastructure/prisma-expense.repository';

@Module({
  imports: [AuthModule, GroupsModule, AttachmentsModule],
  controllers: [ExpensesController],
  providers: [
    CreateExpenseUseCase,
    ListExpensesUseCase,
    GetExpenseUseCase,
    UploadAttachmentUseCase,
    GetAttachmentUseCase,
    { provide: ExpenseRepository, useClass: PrismaExpenseRepository },
  ],
  exports: [ExpenseRepository],
})
export class ExpensesModule {}
