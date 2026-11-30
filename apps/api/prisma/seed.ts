// Seed de desarrollo: 3 usuarios de prueba + un grupo con gastos para ver balances de inmediato.
// La password de prueba vive SOLO acá y en el README; nunca en código productivo.
// Es idempotente: si los usuarios ya existen, no hace nada (el contenedor lo corre en cada arranque de dev).
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from '@node-rs/argon2';
import { PrismaClient } from '../src/generated/prisma/client';
import { SplitStrategyFactory } from '../src/modules/expenses/domain/split-strategy.factory';
import { parseAmount } from '../src/shared/domain/money';

const TEST_PASSWORD = 'Test1234!';
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const daysAgo = (n: number): Date => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return new Date(d.toISOString().slice(0, 10) + 'T00:00:00.000Z');
};

async function main(): Promise<void> {
  const emails = ['test@example.com', 'ana@example.com', 'luis@example.com'];
  if ((await prisma.user.count({ where: { email: { in: emails } } })) > 0) {
    console.log('Seed: ya existen usuarios de prueba, no hago nada.');
    return;
  }

  const passwordHash = await hash(TEST_PASSWORD);
  const [test, ana, luis] = await Promise.all(
    [
      [emails[0], 'Test'],
      [emails[1], 'Ana'],
      [emails[2], 'Luis'],
    ].map(([email, displayName]) => prisma.user.create({ data: { email, displayName, passwordHash } })),
  );

  const group = await prisma.group.create({
    data: {
      name: 'Cena de viernes',
      description: 'Grupo de ejemplo para probar balances',
      defaultCurrency: 'ARS',
      createdById: test.id,
      memberships: { create: [test, ana, luis].map((u) => ({ userId: u.id })) },
    },
  });

  const memberIds = [test.id, ana.id, luis.id];
  const expenses = [
    { description: 'Cena en La Perla', amount: '9000.00', currency: 'ARS', payer: ana, selected: null, days: 3 },
    { description: 'Taxi de vuelta', amount: '1500.00', currency: 'ARS', payer: luis, selected: [luis, test], days: 3 },
    {
      description: 'Bebidas (no divide exacto)',
      amount: '2500.01',
      currency: 'ARS',
      payer: test,
      selected: null,
      days: 2,
    },
    { description: 'Nafta', amount: '60.00', currency: 'USD', payer: test, selected: [test, ana], days: 1 },
    { description: 'Souvenirs', amount: '45.00', currency: 'USD', payer: ana, selected: null, days: 0 },
  ];

  for (const e of expenses) {
    const totalMinor = parseAmount(e.amount, e.currency);
    const shares = SplitStrategyFactory.create(e.selected ? 'SELECTED' : 'ALL').split({
      totalMinor,
      groupMemberIds: memberIds,
      selectedUserIds: e.selected?.map((u) => u.id),
    });
    await prisma.expense.create({
      data: {
        groupId: group.id,
        description: e.description,
        amountMinor: totalMinor,
        currency: e.currency,
        paidById: e.payer.id,
        createdById: e.payer.id,
        expenseDate: daysAgo(e.days),
        participants: { create: shares.map((s) => ({ userId: s.userId, shareMinor: s.shareMinor })) },
      },
    });
  }
  console.log('Seed: 3 usuarios, 1 grupo y 5 gastos creados.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
