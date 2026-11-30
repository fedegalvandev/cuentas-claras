import { INestApplication } from '@nestjs/common';
import { readdirSync } from 'node:fs';
import request from 'supertest';
import { bearer, createApp, PNG, register, resetDb } from './helpers';

describe('Grupos, gastos, balances y adjuntos (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createApp();
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app.close());

  /** Ana crea el grupo; Luis entra por invitación por email; Test entra por link. */
  async function setup() {
    const ana = await register(app, 'ana');
    const luis = await register(app, 'luis');
    const test = await register(app, 'test');
    const group = (
      await http()
        .post('/groups')
        .set(...bearer(ana.token))
        .send({ name: 'Cena', defaultCurrency: 'ARS' })
        .expect(201)
    ).body;

    const added = await http()
      .post(`/groups/${group.id}/invitations`)
      .set(...bearer(ana.token))
      .send({ email: luis.email })
      .expect(201);
    expect(added.body).toEqual({ status: 'added' }); // el usuario ya existía: se agrega directo

    const link = (
      await http()
        .post(`/groups/${group.id}/invite-links`)
        .set(...bearer(ana.token))
        .send({ expiresInDays: 3 })
        .expect(201)
    ).body;
    await http()
      .post('/groups/join')
      .set(...bearer(test.token))
      .send({ token: link.token })
      .expect(200);
    return { ana, luis, test, group, link };
  }

  const newExpense = (token: string, groupId: string, body: object) =>
    http()
      .post(`/groups/${groupId}/expenses`)
      .set(...bearer(token))
      .send(body);

  it('crea un gasto dividido entre todos con redondeo determinístico', async () => {
    const { ana, group } = await setup();
    const res = await newExpense(ana.token, group.id, {
      description: 'Cena',
      amount: '10.00',
      currency: 'ARS',
      paidByUserId: ana.id,
      splitMode: 'ALL',
      expenseDate: '2026-11-20',
    }).expect(201);

    expect(res.body.amountMinor).toBe(1000);
    expect(res.body.expenseDate).toBe('2026-11-20');
    const shares = res.body.participants.map((p: { shareMinor: number }) => p.shareMinor).sort();
    expect(shares).toEqual([333, 333, 334]);
    expect(shares.reduce((a: number, b: number) => a + b, 0)).toBe(1000);
  });

  it('usa la fecha de hoy por defecto y valida el input', async () => {
    const { ana, luis, group } = await setup();
    const ok = await newExpense(ana.token, group.id, {
      description: 'Taxi',
      amount: '5',
      currency: 'USD',
      paidByUserId: luis.id,
      splitMode: 'SELECTED',
      participantUserIds: [luis.id],
    }).expect(201);
    expect(ok.body.expenseDate).toBe(new Date().toISOString().slice(0, 10));

    const base = { description: 'x', amount: '5', currency: 'ARS', paidByUserId: ana.id, splitMode: 'ALL' };
    expect((await newExpense(ana.token, group.id, { ...base, amount: '0' }).expect(422)).body.code).toBe(
      'INVALID_AMOUNT',
    );
    expect((await newExpense(ana.token, group.id, { ...base, amount: '1.999' }).expect(422)).body.code).toBe(
      'INVALID_AMOUNT',
    );
    expect((await newExpense(ana.token, group.id, { ...base, currency: 'XXQ' }).expect(422)).body.code).toBe(
      'UNSUPPORTED_CURRENCY',
    );
    expect(
      (await newExpense(ana.token, group.id, { ...base, splitMode: 'SELECTED', participantUserIds: [] }).expect(422))
        .body.code,
    ).toBe('NO_PARTICIPANTS');
    const stranger = await register(app, 'stranger');
    expect((await newExpense(ana.token, group.id, { ...base, paidByUserId: stranger.id }).expect(422)).body.code).toBe(
      'PARTICIPANT_NOT_MEMBER',
    );
    await newExpense(ana.token, group.id, { ...base, description: '' }).expect(400);
    await newExpense(ana.token, group.id, { ...base, amount: 5 }).expect(400); // número, no string
  });

  it('un no miembro no ve ni opera el grupo (404)', async () => {
    const { ana, group } = await setup();
    const stranger = await register(app, 'stranger');
    await http()
      .get(`/groups/${group.id}`)
      .set(...bearer(stranger.token))
      .expect(404);
    await http()
      .get(`/groups/${group.id}/expenses`)
      .set(...bearer(stranger.token))
      .expect(404);
    await http()
      .get(`/groups/${group.id}/balances`)
      .set(...bearer(stranger.token))
      .expect(404);
    await newExpense(stranger.token, group.id, {
      description: 'x',
      amount: '1',
      currency: 'ARS',
      paidByUserId: ana.id,
      splitMode: 'ALL',
    }).expect(404);
  });

  it('calcula balances por moneda y las transferencias sugeridas', async () => {
    const { ana, luis, test, group } = await setup();
    // ARS: Ana paga 90.00 entre los 3; Luis paga 15.00 entre Luis y Test.
    await newExpense(ana.token, group.id, {
      description: 'Cena',
      amount: '90.00',
      currency: 'ARS',
      paidByUserId: ana.id,
      splitMode: 'ALL',
    }).expect(201);
    await newExpense(luis.token, group.id, {
      description: 'Taxi',
      amount: '15.00',
      currency: 'ARS',
      paidByUserId: luis.id,
      splitMode: 'SELECTED',
      participantUserIds: [luis.id, test.id],
    }).expect(201);
    // USD: Test paga 60.00 entre Test y Ana.
    await newExpense(test.token, group.id, {
      description: 'Nafta',
      amount: '60.00',
      currency: 'USD',
      paidByUserId: test.id,
      splitMode: 'SELECTED',
      participantUserIds: [test.id, ana.id],
    }).expect(201);

    const res = await http()
      .get(`/groups/${group.id}/balances`)
      .set(...bearer(luis.token))
      .expect(200);
    const by = Object.fromEntries(res.body.currencies.map((c: { currency: string }) => [c.currency, c]));

    const net = (cur: string) =>
      Object.fromEntries(
        by[cur].members.map((m: { displayName: string; netMinor: number }) => [m.displayName, m.netMinor]),
      );
    expect(net('ARS')).toEqual({ ana: 6000, luis: -2250, test: -3750 });
    expect(net('USD')).toEqual({ ana: -3000, luis: 0, test: 3000 });

    // Cada moneda suma cero.
    for (const cur of ['ARS', 'USD']) {
      expect(by[cur].members.reduce((a: number, m: { netMinor: number }) => a + m.netMinor, 0)).toBe(0);
    }
    expect(by.ARS.settlements).toEqual([
      expect.objectContaining({ fromName: 'test', toName: 'ana', amountMinor: 3750 }),
      expect.objectContaining({ fromName: 'luis', toName: 'ana', amountMinor: 2250 }),
    ]);
    expect(by.USD.settlements).toEqual([
      expect.objectContaining({ fromName: 'ana', toName: 'test', amountMinor: 3000 }),
    ]);
  });

  it('lista con paginación y devuelve el detalle de un gasto', async () => {
    const { ana, group } = await setup();
    const ids: string[] = [];
    for (const date of ['2026-11-01', '2026-11-03', '2026-11-02']) {
      const r = await newExpense(ana.token, group.id, {
        description: date,
        amount: '3',
        currency: 'ARS',
        paidByUserId: ana.id,
        splitMode: 'ALL',
        expenseDate: date,
      }).expect(201);
      ids.push(r.body.id);
    }
    const list = await http()
      .get(`/groups/${group.id}/expenses?limit=2`)
      .set(...bearer(ana.token))
      .expect(200);
    expect(list.body.total).toBe(3);
    expect(list.body.items.map((e: { description: string }) => e.description)).toEqual(['2026-11-03', '2026-11-02']);

    const detail = await http()
      .get(`/groups/${group.id}/expenses/${ids[0]}`)
      .set(...bearer(ana.token))
      .expect(200);
    expect(detail.body.participants).toHaveLength(3);
    expect(detail.body.attachment).toBeNull();
    await http()
      .get(`/groups/${group.id}/expenses?limit=1000`)
      .set(...bearer(ana.token))
      .expect(400);
  });

  it('invite links: sirven, se pueden revocar y un link inválido se rechaza', async () => {
    const { ana, group, link } = await setup();
    const list = await http()
      .get(`/groups/${group.id}/invite-links`)
      .set(...bearer(ana.token))
      .expect(200);
    expect(list.body[0]).not.toHaveProperty('token'); // el token nunca se vuelve a mostrar
    expect(link.url).toContain(`join?token=${link.token}`);

    await http()
      .delete(`/groups/${group.id}/invite-links/${link.id}`)
      .set(...bearer(ana.token))
      .expect(204);
    const late = await register(app, 'late');
    const res = await http()
      .post('/groups/join')
      .set(...bearer(late.token))
      .send({ token: link.token })
      .expect(400);
    expect(res.body.code).toBe('INVITE_LINK_INVALID');
    await http()
      .post('/groups/join')
      .set(...bearer(late.token))
      .send({ token: 'x'.repeat(43) })
      .expect(400);
  });

  it('adjuntos: valida tipo real, reemplaza borrando el anterior y solo miembros descargan', async () => {
    const { ana, group } = await setup();
    const expense = (
      await newExpense(ana.token, group.id, {
        description: 'Cena',
        amount: '10',
        currency: 'ARS',
        paidByUserId: ana.id,
        splitMode: 'ALL',
      }).expect(201)
    ).body;
    const url = `/groups/${group.id}/expenses/${expense.id}/attachment`;
    const dir = process.env.ATTACHMENTS_DIR!;

    await http()
      .get(url)
      .set(...bearer(ana.token))
      .expect(404); // todavía no hay adjunto

    // Un "jpg" que en realidad es texto: se rechaza por magic bytes.
    const fake = await http()
      .put(url)
      .set(...bearer(ana.token))
      .attach('file', Buffer.from('hola'), { filename: 'foto.jpg', contentType: 'image/jpeg' })
      .expect(415);
    expect(fake.body.code).toBe('ATTACHMENT_TYPE_NOT_ALLOWED');
    await http()
      .put(url)
      .set(...bearer(ana.token))
      .expect(400); // sin archivo

    const up = await http()
      .put(url)
      .set(...bearer(ana.token))
      .attach('file', PNG, { filename: 'factura.png', contentType: 'image/png' })
      .expect(200);
    expect(up.body).toMatchObject({ mimeType: 'image/png', originalFilename: 'factura.png', sizeBytes: PNG.length });
    expect(readdirSync(dir)).toHaveLength(1);

    const pdf = Buffer.from('%PDF-1.4 test');
    await http()
      .put(url)
      .set(...bearer(ana.token))
      .attach('file', pdf, { filename: 'f.pdf', contentType: 'application/pdf' })
      .expect(200);
    expect(readdirSync(dir)).toHaveLength(1); // el PNG anterior se borró

    const download = await http()
      .get(url)
      .set(...bearer(ana.token))
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(download.headers['content-type']).toContain('application/pdf');
    expect((download.body as Buffer).equals(pdf)).toBe(true);

    const stranger = await register(app, 'stranger');
    await http()
      .get(url)
      .set(...bearer(stranger.token))
      .expect(404); // no miembro
    await http().get(url).expect(401);

    // más de 5 MB
    const big = Buffer.concat([Buffer.from('%PDF'), Buffer.alloc(5 * 1024 * 1024)]);
    await http()
      .put(url)
      .set(...bearer(ana.token))
      .attach('file', big, { filename: 'big.pdf', contentType: 'application/pdf' })
      .expect(413);
  });
});
