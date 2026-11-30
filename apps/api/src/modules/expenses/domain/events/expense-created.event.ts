// PATRÓN: Domain Event - hecho ocurrido: se cargó un gasto.
// DÓNDE: lo emite CreateExpenseUseCase (después de guardar); lo escucha notifications/.
// POR QUÉ: desacopla la creación del gasto de sus efectos secundarios (log, notificación).
export class ExpenseCreatedEvent {
  constructor(
    public readonly expenseId: string,
    public readonly groupId: string,
    public readonly createdByUserId: string,
    public readonly description: string,
    public readonly amountMinor: bigint,
    public readonly currency: string,
  ) {}
}
