import { EqualSplitStrategy } from './equal-split.strategy';
import { UnknownSplitModeError } from './expenses.errors';
import { SelectedMembersSplitStrategy } from './selected-members-split.strategy';
import { SplitStrategy } from './split-strategy';

export type SplitMode = 'ALL' | 'SELECTED';

// PATRÓN: Factory - elige la estrategia de división según el `splitMode` del input.
// DÓNDE: domain; lo usa CreateExpenseUseCase.
// POR QUÉ: el caso de uso queda sin if/switch; agregar otro modo toca solo este archivo.
export const SplitStrategyFactory = {
  create(mode: string): SplitStrategy {
    switch (mode) {
      case 'ALL':
        return new EqualSplitStrategy();
      case 'SELECTED':
        return new SelectedMembersSplitStrategy();
      default:
        throw new UnknownSplitModeError(mode);
    }
  },
};
