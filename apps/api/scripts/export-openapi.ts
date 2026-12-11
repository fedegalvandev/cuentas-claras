import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';

// Genera openapi.json sin base de datos: `preview` arma el grafo de módulos sin instanciar providers.
// Corre desde dist (nest build) para que el plugin de Swagger infiera los DTOs; con ts-node saldrían vacíos.
async function main(): Promise<void> {
  // Algunos decoradores leen el entorno al cargar el módulo; acá alcanzan valores de relleno (no se conecta a nada).
  process.env.DATABASE_URL ??= 'postgresql://unused';
  process.env.JWT_SECRET ??= 'openapi-export-only-not-a-secret';
  // require (no import estático) para que el entorno ya esté cargado cuando se evalúan los módulos.
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { AppModule } = require('../src/app.module') as typeof import('../src/app.module');
  const { openApiConfig } = require('../src/app.setup') as typeof import('../src/app.setup');
  /* eslint-enable @typescript-eslint/no-require-imports */
  const app = await NestFactory.create(AppModule, { preview: true, logger: false });
  writeFileSync('openapi.json', `${JSON.stringify(SwaggerModule.createDocument(app, openApiConfig), null, 2)}\n`);
  await app.close();
}
void main();
