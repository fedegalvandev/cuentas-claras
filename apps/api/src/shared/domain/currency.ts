// Catálogo de monedas ISO 4217 construido con Intl (sin dependencias ni tabla en la base).
// shortcut: depende de los datos ICU del runtime de Node; si hace falta una lista fija, reemplazar por un JSON.

export interface CurrencyInfo {
  code: string;
  name: string;
  symbol: string;
  minorUnits: number;
}

const codes: string[] = Intl.supportedValuesOf('currency');
const supported = new Set(codes);
const names = new Intl.DisplayNames(['es'], { type: 'currency' });

export function isSupportedCurrency(code: string): boolean {
  return supported.has(code);
}

/** Cantidad de decimales de la moneda (USD/ARS = 2, JPY = 0). */
export function minorUnitsOf(code: string): number {
  return new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions()
    .maximumFractionDigits as number;
}

function symbolOf(code: string): string {
  const parts = new Intl.NumberFormat('es', {
    style: 'currency',
    currency: code,
    currencyDisplay: 'narrowSymbol',
  }).formatToParts(0);
  return parts.find((p) => p.type === 'currency')?.value ?? code;
}

let cache: CurrencyInfo[] | null = null;

export function listCurrencies(): CurrencyInfo[] {
  cache ??= codes.map((code) => ({
    code,
    name: names.of(code) ?? code,
    symbol: symbolOf(code),
    minorUnits: minorUnitsOf(code),
  }));
  return cache;
}
