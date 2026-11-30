// Lógica de balances: funciones puras (sin Nest, sin Prisma). Todo se calcula POR MONEDA.

export interface ExpenseForBalance {
  currency: string;
  paidById: string;
  amountMinor: bigint;
  participants: { userId: string; shareMinor: bigint }[];
}

export interface Settlement {
  fromUserId: string;
  toUserId: string;
  amountMinor: bigint;
}

/** currency -> (userId -> neto). Neto > 0: le deben. Neto < 0: debe. */
export type NetBalances = Map<string, Map<string, bigint>>;

/** neto[u] = Σ pagado por u − Σ parte de u. Por construcción, Σ neto = 0 en cada moneda. */
export function computeNetBalances(expenses: ExpenseForBalance[]): NetBalances {
  const result: NetBalances = new Map();
  const add = (currency: string, userId: string, delta: bigint): void => {
    const byUser = result.get(currency) ?? new Map<string, bigint>();
    byUser.set(userId, (byUser.get(userId) ?? 0n) + delta);
    result.set(currency, byUser);
  };
  for (const e of expenses) {
    add(e.currency, e.paidById, e.amountMinor);
    for (const p of e.participants) add(e.currency, p.userId, -p.shareMinor);
  }
  return result;
}

/**
 * Transferencias sugeridas (simplificación) con dos punteros. Determinístico:
 * acreedores y deudores se ordenan por monto desc y luego por userId asc, así la misma
 * entrada (en cualquier orden) produce siempre el mismo resultado.
 * shortcut: no garantiza el mínimo de transferencias (problema NP-difícil); alcanza para grupos chicos.
 */
export function computeSettlements(net: Map<string, bigint>): Settlement[] {
  const byAmountThenId = (a: [string, bigint], b: [string, bigint]): number =>
    a[1] === b[1] ? (a[0] < b[0] ? -1 : 1) : a[1] > b[1] ? -1 : 1;

  const creditors = [...net].filter(([, v]) => v > 0n).sort(byAmountThenId);
  const debtors = [...net]
    .filter(([, v]) => v < 0n)
    .map(([id, v]): [string, bigint] => [id, -v])
    .sort(byAmountThenId);

  const settlements: Settlement[] = [];
  let c = 0;
  let d = 0;
  while (c < creditors.length && d < debtors.length) {
    const amount = creditors[c][1] < debtors[d][1] ? creditors[c][1] : debtors[d][1];
    settlements.push({ fromUserId: debtors[d][0], toUserId: creditors[c][0], amountMinor: amount });
    creditors[c][1] -= amount;
    debtors[d][1] -= amount;
    if (creditors[c][1] === 0n) c++;
    if (debtors[d][1] === 0n) d++;
  }
  return settlements;
}
