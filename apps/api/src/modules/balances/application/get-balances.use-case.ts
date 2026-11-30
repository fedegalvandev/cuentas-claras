import { Injectable } from '@nestjs/common';
import { ExpenseRepository } from '../../expenses/domain/expense.repository';
import { GroupRepository } from '../../groups/domain/group.repository';
import { GroupNotFoundError } from '../../groups/domain/groups.errors';
import { computeNetBalances, computeSettlements } from '../domain/balance-calculator';

export interface CurrencyBalance {
  currency: string;
  members: { userId: string; displayName: string; netMinor: bigint }[];
  settlements: {
    fromUserId: string;
    fromName: string;
    toUserId: string;
    toName: string;
    amountMinor: bigint;
  }[];
}

@Injectable()
export class GetBalancesUseCase {
  constructor(
    private readonly groups: GroupRepository,
    private readonly expenses: ExpenseRepository,
  ) {}

  async execute(groupId: string, userId: string): Promise<CurrencyBalance[]> {
    const group = await this.groups.findForMember(groupId, userId);
    if (!group) throw new GroupNotFoundError();
    const names = new Map(group.members.map((m) => [m.userId, m.displayName]));
    const name = (id: string): string => names.get(id) ?? 'Desconocido';

    const net = computeNetBalances(await this.expenses.listForBalance(groupId));
    return [...net.keys()].sort().map((currency) => {
      const byUser = net.get(currency)!;
      return {
        currency,
        members: group.members.map((m) => ({
          userId: m.userId,
          displayName: m.displayName,
          netMinor: byUser.get(m.userId) ?? 0n,
        })),
        settlements: computeSettlements(byUser).map((s) => ({
          fromUserId: s.fromUserId,
          fromName: name(s.fromUserId),
          toUserId: s.toUserId,
          toName: name(s.toUserId),
          amountMinor: s.amountMinor,
        })),
      };
    });
  }
}
