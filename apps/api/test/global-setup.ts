import { execSync } from 'node:child_process';
import { testEnv } from './test-env';

// Aplica las migraciones sobre la base de test antes de correr los e2e.
export default function globalSetup(): void {
  Object.assign(process.env, testEnv());
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });
}
