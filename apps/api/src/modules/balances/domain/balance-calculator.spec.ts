import { computeNetBalances, computeSettlements, ExpenseForBalance } from './balance-calculator';

const expense = (
  currency: string,
  paidById: string,
  amountMinor: bigint,
  shares: Record<string, bigint>,
): ExpenseForBalance => ({
  currency,
  paidById,
  amountMinor,
  participants: Object.entries(shares).map(([userId, shareMinor]) => ({ userId, shareMinor })),
});

const total = (m: Map<string, bigint>): bigint => [...m.values()].reduce((a, b) => a + b, 0n);

describe('computeNetBalances', () => {
  const expenses = [
    expense('ARS', 'ana', 9000n, { ana: 3000n, luis: 3000n, test: 3000n }),
    expense('ARS', 'luis', 1500n, { luis: 750n, test: 750n }), // subconjunto: ana no participa
    expense('USD', 'test', 6000n, { test: 3000n, ana: 3000n }),
  ];

  it('calcula el neto por usuario y por moneda', () => {
    const net = computeNetBalances(expenses);
    expect(net.get('ARS')).toEqual(
      new Map([
        ['ana', 6000n],
        ['luis', -2250n],
        ['test', -3750n],
      ]),
    );
    expect(net.get('USD')).toEqual(
      new Map([
        ['test', 3000n],
        ['ana', -3000n],
      ]),
    );
  });

  it('las monedas no se mezclan y cada una suma cero', () => {
    const net = computeNetBalances(expenses);
    expect([...net.keys()].sort()).toEqual(['ARS', 'USD']);
    for (const byUser of net.values()) expect(total(byUser)).toBe(0n);
  });

  it('el pagador puede no participar del gasto', () => {
    const net = computeNetBalances([expense('ARS', 'ana', 1000n, { luis: 1000n })]);
    expect(net.get('ARS')).toEqual(
      new Map([
        ['ana', 1000n],
        ['luis', -1000n],
      ]),
    );
  });

  it('sin gastos no hay balances', () => {
    expect(computeNetBalances([]).size).toBe(0);
  });
});

describe('computeSettlements', () => {
  it('deja a todos en cero', () => {
    const net = new Map([
      ['ana', 6000n],
      ['luis', -2250n],
      ['test', -3750n],
    ]);
    const settlements = computeSettlements(net);
    const after = new Map(net);
    for (const s of settlements) {
      after.set(s.fromUserId, after.get(s.fromUserId)! + s.amountMinor);
      after.set(s.toUserId, after.get(s.toUserId)! - s.amountMinor);
    }
    expect([...after.values()].every((v) => v === 0n)).toBe(true);
  });

  it('cada usuario aparece solo como pagador o solo como cobrador', () => {
    const settlements = computeSettlements(
      new Map([
        ['a', 500n],
        ['b', 300n],
        ['c', -400n],
        ['d', -400n],
      ]),
    );
    const payers = new Set(settlements.map((s) => s.fromUserId));
    const receivers = new Set(settlements.map((s) => s.toUserId));
    expect([...payers].some((p) => receivers.has(p))).toBe(false);
  });

  it('ejemplo concreto', () => {
    expect(
      computeSettlements(
        new Map([
          ['ana', 6000n],
          ['luis', -2250n],
          ['test', -3750n],
        ]),
      ),
    ).toEqual([
      { fromUserId: 'test', toUserId: 'ana', amountMinor: 3750n },
      { fromUserId: 'luis', toUserId: 'ana', amountMinor: 2250n },
    ]);
  });

  it('es determinístico: la misma entrada en cualquier orden da siempre el mismo resultado', () => {
    // montos repetidos a propósito, para ejercitar el desempate por userId
    const entries: [string, bigint][] = [
      ['a', 300n],
      ['b', 300n],
      ['c', -200n],
      ['d', -200n],
      ['e', -200n],
    ];
    const expected = computeSettlements(new Map(entries));
    for (let i = 0; i < 20; i++) {
      const shuffled = [...entries].sort(() => Math.random() - 0.5);
      expect(computeSettlements(new Map(shuffled))).toEqual(expected);
    }
    expect(computeSettlements(new Map(entries))).toEqual(expected); // y repetible
  });

  it('sin deudas no hay transferencias', () => {
    expect(
      computeSettlements(
        new Map([
          ['a', 0n],
          ['b', 0n],
        ]),
      ),
    ).toEqual([]);
  });
});
