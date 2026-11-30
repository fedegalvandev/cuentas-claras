import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ExpensesModule } from '../expenses/expenses.module';
import { GroupsModule } from '../groups/groups.module';
import { GetBalancesUseCase } from './application/get-balances.use-case';
import { BalancesController } from './http/balances.controller';

@Module({
  imports: [AuthModule, GroupsModule, ExpensesModule],
  controllers: [BalancesController],
  providers: [GetBalancesUseCase],
})
export class BalancesModule {}
