import request from 'supertest';
import { createUser, resetState, seedEvent, startTestApp, TestContext } from './helpers.js';

describe('App', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await resetState(ctx);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('returns 404 for unknown routes under /api', async () => {
    await request(ctx.app.getHttpServer()).get('/api/nope').expect(404);
  });

  describe('GET /api/health', () => {
    it('answers without a token and confirms the database is reachable', async () => {
      const response = await request(ctx.app.getHttpServer()).get('/api/health').expect(200);

      expect(response.body).toEqual({ status: 'ok', database: 'up' });
    });
  });

  describe('compression', () => {
    it('gzips list responses for clients that accept it', async () => {
      const user = await createUser(ctx);
      for (let i = 0; i < 20; i++) await seedEvent(ctx);

      const response = await request(ctx.app.getHttpServer())
        .get('/api/events')
        .set('Authorization', user.authHeader)
        .set('Accept-Encoding', 'gzip')
        .expect(200);

      expect(response.headers['content-encoding']).toBe('gzip');
      expect(response.body.items).toHaveLength(20);
    });
  });
});
