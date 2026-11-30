import { distributeEqually, ParticipantShare } from './distribute-equally';
import { SplitInput, SplitStrategy } from './split-strategy';

// PATRÓN: Strategy (concreta) - división igualitaria entre TODOS los miembros del grupo.
export class EqualSplitStrategy implements SplitStrategy {
  split({ totalMinor, groupMemberIds }: SplitInput): ParticipantShare[] {
    return distributeEqually(totalMinor, groupMemberIds);
  }
}
