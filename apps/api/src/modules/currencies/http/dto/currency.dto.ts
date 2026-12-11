export class CurrencyResponseDto {
  code!: string;
  name!: string;
  symbol!: string;
  /** Decimales de la moneda (ARS/USD = 2, JPY = 0). */
  minorUnits!: number;
}
