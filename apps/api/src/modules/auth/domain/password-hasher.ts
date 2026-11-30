// PATRÓN: Ports & Adapters - puerto para hashear passwords (adaptador: Argon2PasswordHasher).
// DÓNDE: puerto en domain, adaptador en infrastructure.
// POR QUÉ: el algoritmo de hash es un detalle intercambiable; los casos de uso no lo conocen.
export abstract class PasswordHasher {
  abstract hash(plain: string): Promise<string>;
  abstract verify(hash: string, plain: string): Promise<boolean>;
}
