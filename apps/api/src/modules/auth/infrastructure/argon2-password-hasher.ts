import { Injectable } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { PasswordHasher } from '../domain/password-hasher';

// PATRÓN: Ports & Adapters (adaptador) - implementa PasswordHasher con argon2id.
// POR QUÉ: @node-rs/argon2 trae binarios precompilados, no hay que compilar nada en Docker.
@Injectable()
export class Argon2PasswordHasher extends PasswordHasher {
  hash(plain: string): Promise<string> {
    return hash(plain);
  }
  verify(hashed: string, plain: string): Promise<boolean> {
    return verify(hashed, plain).catch(() => false);
  }
}
