import { ParticipantShare } from './distribute-equally';

export interface SplitInput {
  totalMinor: bigint;
  /** Todos los miembros del grupo. */
  groupMemberIds: string[];
  /** Solo para la estrategia "seleccionados". */
  selectedUserIds?: string[];
}

// PATRÓN: Strategy - interfaz común de las formas de dividir un gasto.
// DÓNDE: domain; implementaciones en equal-split.strategy.ts y selected-members-split.strategy.ts.
// POR QUÉ: las formas de dividir son intercambiables y comparten firma; el caso de uso no
// necesita saber cuál se aplica. Contrato: la suma de shares == totalMinor.
export interface SplitStrategy {
  split(input: SplitInput): ParticipantShare[];
}
