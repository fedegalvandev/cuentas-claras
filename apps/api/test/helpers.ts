import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/shared/infrastructure/prisma/prisma.service';

export async function createApp(): Promise<INestApplication> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export async function resetDb(app: INestApplication): Promise<void> {
  // CASCADE limpia todo lo que cuelga de users (grupos, gastos, adjuntos...).
  await app.get(PrismaService).$executeRawUnsafe('TRUNCATE TABLE users CASCADE');
}

export async function register(
  app: INestApplication,
  name: string,
): Promise<{ token: string; id: string; email: string }> {
  const email = `${name}@example.com`;
  const res = await request(app.getHttpServer())
    .post('/auth/register')
    .send({ email, password: 'Test1234!', displayName: name })
    .expect(201);
  return { token: res.body.accessToken, id: res.body.user.id, email };
}

export const bearer = (token: string): [string, string] => ['Authorization', `Bearer ${token}`];

/** PNG mínimo válido (firma + relleno): alcanza para pasar la validación por magic bytes. */
export const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
