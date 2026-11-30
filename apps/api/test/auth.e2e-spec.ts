import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bearer, createApp, register, resetDb } from './helpers';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  it('GET /health responde ok con la base arriba', async () => {
    const res = await http().get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', database: 'up' });
  });

  it('registra, rechaza email duplicado (sin importar mayúsculas) y no expone el hash', async () => {
    const res = await http()
      .post('/auth/register')
      .send({ email: 'Ana@Example.com', password: 'Test1234!', displayName: 'Ana' })
      .expect(201);
    expect(res.body.user).toEqual({ id: expect.any(String), email: 'ana@example.com', displayName: 'Ana' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');

    const dup = await http()
      .post('/auth/register')
      .send({ email: 'ana@example.com', password: 'Test1234!', displayName: 'Otra' })
      .expect(409);
    expect(dup.body.code).toBe('EMAIL_TAKEN');
  });

  it('valida el body (displayName de 2 a 40, password >= 8, campos extra)', async () => {
    const base = { email: 'x@example.com', password: 'Test1234!', displayName: 'Xi' };
    await http()
      .post('/auth/register')
      .send({ ...base, displayName: 'X' })
      .expect(400);
    await http()
      .post('/auth/register')
      .send({ ...base, displayName: 'X'.repeat(41) })
      .expect(400);
    await http()
      .post('/auth/register')
      .send({ ...base, password: 'corta' })
      .expect(400);
    await http()
      .post('/auth/register')
      .send({ ...base, isAdmin: true })
      .expect(400);
  });

  it('login correcto, y mismo error para email inexistente y password incorrecta', async () => {
    await register(app, 'ana');
    const ok = await http().post('/auth/login').send({ email: 'ana@example.com', password: 'Test1234!' }).expect(200);
    expect(ok.body.accessToken).toEqual(expect.any(String));

    const wrongPass = await http()
      .post('/auth/login')
      .send({ email: 'ana@example.com', password: 'nope-nope' })
      .expect(401);
    const noUser = await http().post('/auth/login').send({ email: 'x@example.com', password: 'Test1234!' }).expect(401);
    expect(wrongPass.body).toEqual(noUser.body);
  });

  it('/auth/me y /auth/logout piden token', async () => {
    const ana = await register(app, 'ana');
    await http().get('/auth/me').expect(401);
    await http().get('/auth/me').set('Authorization', 'Bearer basura').expect(401);
    const me = await http()
      .get('/auth/me')
      .set(...bearer(ana.token))
      .expect(200);
    expect(me.body.email).toBe('ana@example.com');
    await http()
      .post('/auth/logout')
      .set(...bearer(ana.token))
      .expect(204);
  });

  it('una invitación pendiente se activa al registrarse con ese email', async () => {
    const ana = await register(app, 'ana');
    const group = await http()
      .post('/groups')
      .set(...bearer(ana.token))
      .send({ name: 'Viaje', defaultCurrency: 'ARS' })
      .expect(201);

    const invite = await http()
      .post(`/groups/${group.body.id}/invitations`)
      .set(...bearer(ana.token))
      .send({ email: 'Nuevo@Example.com' })
      .expect(201);
    expect(invite.body).toEqual({ status: 'invited' });
    await http()
      .post(`/groups/${group.body.id}/invitations`)
      .set(...bearer(ana.token))
      .send({ email: 'nuevo@example.com' })
      .expect(409);

    const nuevo = await register(app, 'nuevo');
    const groups = await http()
      .get('/groups')
      .set(...bearer(nuevo.token))
      .expect(200);
    expect(groups.body.map((g: { id: string }) => g.id)).toEqual([group.body.id]);
  });
});
