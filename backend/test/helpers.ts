import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createApp } from '../src/app.factory.js';
import { EventListCache } from '../src/events/event-list-cache.js';
import type { Prisma, Role } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

export interface TestContext {
  app: INestApplication;
  prisma: PrismaService;
}

export interface TestUser {
  id: string;
  authHeader: string;
}

export async function startTestApp(): Promise<TestContext> {
  const app = await createApp();
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

export async function resetDatabase(prisma: PrismaService) {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;

  const tableList = tables.map(({ tablename }) => `"${tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE ${tableList} RESTART IDENTITY CASCADE`);
}

// Tests seed rows straight into the database, which the list cache cannot see.
export async function resetState(ctx: TestContext) {
  await resetDatabase(ctx.prisma);
  ctx.app.get(EventListCache).clear();
}

let userCounter = 0;

// Skips the HTTP login so tests that are not about auth stay fast.
export async function createUser(ctx: TestContext, role: Role = 'USER'): Promise<TestUser> {
  userCounter += 1;
  const user = await ctx.prisma.user.create({
    data: {
      name: `Test ${role.toLowerCase()} ${userCounter}`,
      email: `${role.toLowerCase()}${userCounter}@example.com`,
      passwordHash: 'not-used-in-these-tests',
      role,
    },
  });
  const token = ctx.app.get(JwtService).sign({ sub: user.id, role });
  return { id: user.id, authHeader: `Bearer ${token}` };
}

export function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

let eventCounter = 0;

// Inserts straight into the database so tests can also create events that already started.
export async function seedEvent(ctx: TestContext, overrides: Partial<Prisma.EventCreateInput> = {}) {
  eventCounter += 1;
  return ctx.prisma.event.create({
    data: {
      code: `EVT-${eventCounter}`,
      name: `Event ${eventCounter}`,
      venue: 'Town Hall, Mumbai',
      category: 'CONCERT',
      startsAt: hoursFromNow(24),
      priceInCents: 50000,
      seatsAvailable: 50,
      ...overrides,
    },
  });
}
