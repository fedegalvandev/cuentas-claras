import { distributeEqually } from './distribute-equally';
import { NoParticipantsError, ParticipantNotMemberError, UnknownSplitModeError } from './expenses.errors';
import { SplitStrategyFactory } from './split-strategy.factory';

const sum = (shares: { shareMinor: bigint }[]): bigint => shares.reduce((acc, s) => acc + s.shareMinor, 0n);
const amounts = (shares: { shareMinor: bigint }[]): bigint[] => shares.map((s) => s.shareMinor);

describe('distributeEqually', () => {
  it('divide exacto cuando es divisible', () => {
    expect(amounts(distributeEqually(900n, ['a', 'b', 'c']))).toEqual([300n, 300n, 300n]);
  });

  it('reparte el resto a los primeros ids (orden ascendente)', () => {
    expect(distributeEqually(1000n, ['c', 'a', 'b'])).toEqual([
      { userId: 'a', shareMinor: 334n },
      { userId: 'b', shareMinor: 333n },
      { userId: 'c', shareMinor: 333n },
    ]);
    expect(amounts(distributeEqually(100000n, ['a', 'b', 'c']))).toEqual([33334n, 33333n, 33333n]);
  });

  it('1 centavo entre 3: 1, 0, 0', () => {
    expect(amounts(distributeEqually(1n, ['a', 'b', 'c']))).toEqual([1n, 0n, 0n]);
  });

  it('la suma siempre es el total, para muchos casos', () => {
    for (let total = 1n; total <= 200n; total++) {
      for (let n = 1; n <= 9; n++) {
        const ids = Array.from({ length: n }, (_, i) => `u${i}`);
        expect(sum(distributeEqually(total, ids))).toBe(total);
      }
    }
  });

  it('es determinístico: no depende del orden de entrada', () => {
    expect(distributeEqually(1001n, ['z', 'x', 'y'])).toEqual(distributeEqually(1001n, ['x', 'y', 'z']));
  });
});

describe('estrategias de división', () => {
  const members = ['a', 'b', 'c', 'd'];

  it('ALL: divide entre todos los miembros', () => {
    const shares = SplitStrategyFactory.create('ALL').split({ totalMinor: 1000n, groupMemberIds: members });
    expect(shares.map((s) => s.userId)).toEqual(members);
    expect(sum(shares)).toBe(1000n);
  });

  it('SELECTED: divide solo entre un subconjunto', () => {
    const shares = SplitStrategyFactory.create('SELECTED').split({
      totalMinor: 1001n,
      groupMemberIds: members,
      selectedUserIds: ['d', 'b'],
    });
    expect(shares).toEqual([
      { userId: 'b', shareMinor: 501n },
      { userId: 'd', shareMinor: 500n },
    ]);
  });

  it('SELECTED: ignora duplicados', () => {
    const shares = SplitStrategyFactory.create('SELECTED').split({
      totalMinor: 100n,
      groupMemberIds: members,
      selectedUserIds: ['a', 'a'],
    });
    expect(shares).toEqual([{ userId: 'a', shareMinor: 100n }]);
  });

  it('SELECTED: exige al menos uno y que sean miembros', () => {
    const strategy = SplitStrategyFactory.create('SELECTED');
    expect(() => strategy.split({ totalMinor: 10n, groupMemberIds: members, selectedUserIds: [] })).toThrow(
      NoParticipantsError,
    );
    expect(() => strategy.split({ totalMinor: 10n, groupMemberIds: members, selectedUserIds: ['zzz'] })).toThrow(
      ParticipantNotMemberError,
    );
  });

  it('el factory rechaza modos desconocidos', () => {
    expect(() => SplitStrategyFactory.create('PERCENT')).toThrow(UnknownSplitModeError);
  });
});
