import { distributeEqually, ParticipantShare } from './distribute-equally';
import { NoParticipantsError, ParticipantNotMemberError } from './expenses.errors';
import { SplitInput, SplitStrategy } from './split-strategy';

// PATRÓN: Strategy (concreta) - división igualitaria solo entre los miembros elegidos.
// Valida que haya al menos uno y que todos pertenezcan al grupo.
export class SelectedMembersSplitStrategy implements SplitStrategy {
  split({ totalMinor, groupMemberIds, selectedUserIds = [] }: SplitInput): ParticipantShare[] {
    const selected = [...new Set(selectedUserIds)];
    if (selected.length === 0) throw new NoParticipantsError();
    const members = new Set(groupMemberIds);
    if (!selected.every((id) => members.has(id))) throw new ParticipantNotMemberError();
    return distributeEqually(totalMinor, selected);
  }
}
