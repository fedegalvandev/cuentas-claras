import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { PrismaModule } from './shared/infrastructure/prisma/prisma.module';
import { AttachmentsModule } from './modules/attachments/attachments.module';
import { AuthModule } from './modules/auth/auth.module';
import { BalancesModule } from './modules/balances/balances.module';
import { CurrenciesModule } from './modules/currencies/currencies.module';
import { ExpensesModule } from './modules/expenses/expenses.module';
import { GroupsModule } from './modules/groups/groups.module';
import { HealthModule } from './modules/health/health.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    PrismaModule,
    AuthModule,
    CurrenciesModule,
    GroupsModule,
    AttachmentsModule,
    ExpensesModule,
    BalancesModule,
    NotificationsModule,
    HealthModule,
  ],
})
export class AppModule {}
