export class MemberBalanceDto {
  userId!: string;
  displayName!: string;
  /** Unidad mínima; positivo = le deben, negativo = debe. */
  netMinor!: number;
}

export class SettlementDto {
  fromUserId!: string;
  fromName!: string;
  toUserId!: string;
  toName!: string;
  amountMinor!: number;
}

export class CurrencyBalanceDto {
  currency!: string;
  members!: MemberBalanceDto[];
  settlements!: SettlementDto[];
}

export class BalancesResponseDto {
  currencies!: CurrencyBalanceDto[];
}
