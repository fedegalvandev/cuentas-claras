// PATRÓN: Typed domain errors - Error base de dominio con un `code` estable.
// DÓNDE: shared/domain. Lo extienden los errores de cada módulo (modules/*/domain/*.errors.ts).
// POR QUÉ: el dominio y los casos de uso no saben de HTTP. Lanzan errores tipados y el
// DomainErrorFilter (shared/http/filters) es el único lugar que los traduce a status HTTP.
export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
