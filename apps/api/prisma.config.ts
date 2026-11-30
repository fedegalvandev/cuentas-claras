import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// Prisma 7 lee la URL de la base desde acá (migrate, db seed, etc.).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'ts-node prisma/seed.ts' },
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
