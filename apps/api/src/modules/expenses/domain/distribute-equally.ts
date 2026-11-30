export interface ParticipantShare {
  userId: string;
  shareMinor: bigint;
}

/**
 * Reparte `totalMinor` en partes iguales entre `userIds`. Regla de redondeo (determinística):
 *  1. se ordenan los ids ascendente (el resultado no depende del orden de entrada);
 *  2. base = floor(total / n), resto = total - base * n;
 *  3. los primeros `resto` ids reciben base + 1, los demás base.
 * Invariante: la suma de las partes es exactamente `totalMinor`.
 */
export function distributeEqually(totalMinor: bigint, userIds: string[]): ParticipantShare[] {
  const ids = [...userIds].sort();
  const n = BigInt(ids.length);
  const base = totalMinor / n; // bigint: división entera
  const remainder = Number(totalMinor - base * n);
  return ids.map((userId, i) => ({ userId, shareMinor: i < remainder ? base + 1n : base }));
}
