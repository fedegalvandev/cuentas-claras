// PATRÓN: Ports & Adapters (puerto) - contrato para guardar archivos adjuntos.
// DÓNDE: application; adaptador actual en infrastructure/local-disk-storage.adapter.ts.
// POR QUÉ: hoy se guarda en disco; para pasar a S3 se escribe otro adaptador con esta misma
// interfaz y se cambia el provider en attachments.module.ts. Nada más cambia.
export abstract class AttachmentStoragePort {
  abstract save(key: string, data: Buffer): Promise<void>;
  abstract read(key: string): Promise<Buffer>;
  /** No falla si el archivo no existe. */
  abstract delete(key: string): Promise<void>;
}
