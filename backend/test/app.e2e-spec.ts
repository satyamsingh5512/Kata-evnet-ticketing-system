import request from 'supertest';
import { resetDatabase, startTestApp, TestContext } from './helpers.js';

describe('App', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('connects to the test database', async () => {
    await resetDatabase(ctx.prisma);
    const [row] = await ctx.prisma.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;
    expect(row.ok).toBe(1);
  });

  it('returns 404 for unknown routes under /api', async () => {
    await request(ctx.app.getHttpServer()).get('/api/nope').expect(404);
  });
});
