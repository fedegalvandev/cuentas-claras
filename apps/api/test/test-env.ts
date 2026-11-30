import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Los e2e usan una base APARTE de la de desarrollo (nunca se truncan datos de dev).
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://cuentas:cuentas@localhost:5432/cuentas_claras_test';

export const testEnv = (): Record<string, string> => ({
  DATABASE_URL: TEST_DATABASE_URL,
  JWT_SECRET: 'e2e-secret-e2e-secret',
  ATTACHMENTS_DIR: process.env.ATTACHMENTS_DIR ?? mkdtempSync(join(tmpdir(), 'cuentas-claras-e2e-')),
});
