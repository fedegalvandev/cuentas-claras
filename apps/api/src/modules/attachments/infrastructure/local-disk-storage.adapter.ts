import { Injectable } from '@nestjs/common';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { loadEnv } from '../../../config/env';
import { AttachmentStoragePort } from '../application/attachment-storage.port';

// PATRÓN: Ports & Adapters (adaptador) - guarda los adjuntos en un directorio local (volumen en Docker).
@Injectable()
export class LocalDiskStorageAdapter extends AttachmentStoragePort {
  private readonly root = resolve(loadEnv().attachmentsDir);

  // basename(): defensa extra contra path traversal (las keys las genera el servidor igualmente).
  private pathFor(key: string): string {
    return join(this.root, basename(key));
  }

  async save(key: string, data: Buffer): Promise<void> {
    await mkdir(this.root, { recursive: true });
    await writeFile(this.pathFor(key), data);
  }
  read(key: string): Promise<Buffer> {
    return readFile(this.pathFor(key));
  }
  async delete(key: string): Promise<void> {
    await rm(this.pathFor(key), { force: true });
  }
}
