export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

export type AllowedMime = 'image/jpeg' | 'image/png' | 'application/pdf';

const SIGNATURES: { mime: AllowedMime; ext: string; bytes: number[] }[] = [
  { mime: 'image/jpeg', ext: '.jpg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', ext: '.png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: 'application/pdf', ext: '.pdf', bytes: [0x25, 0x50, 0x44, 0x46] }, // "%PDF"
];

/**
 * Detecta el tipo real mirando los primeros bytes (magic bytes). El Content-Type que manda
 * el cliente no se usa: es trivial de falsificar.
 */
export function detectAttachmentType(data: Buffer): { mime: AllowedMime; ext: string } | null {
  const found = SIGNATURES.find((s) => s.bytes.every((b, i) => data[i] === b));
  return found ? { mime: found.mime, ext: found.ext } : null;
}
