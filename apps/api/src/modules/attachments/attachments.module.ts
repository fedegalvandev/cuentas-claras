import { Module } from '@nestjs/common';
import { AttachmentStoragePort } from './application/attachment-storage.port';
import { LocalDiskStorageAdapter } from './infrastructure/local-disk-storage.adapter';

@Module({
  providers: [{ provide: AttachmentStoragePort, useClass: LocalDiskStorageAdapter }],
  exports: [AttachmentStoragePort],
})
export class AttachmentsModule {}
