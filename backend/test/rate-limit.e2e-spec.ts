import request from 'supertest';
import { resetState, startTestApp, TestContext } from './helpers.js';

describe('Rate limiting on auth', () => {
  let ctx: TestContext;
  const normalLimit = process.env.AUTH_RATE_LIMIT_PER_MINUTE;
  const api = () => request(ctx.app.getHttpServer());
  const attemptLogin = () => api().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'whatever-1' });

  beforeAll(async () => {
    process.env.AUTH_RATE_LIMIT_PER_MINUTE = '3';
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await resetState(ctx);
  });

  afterAll(async () => {
    process.env.AUTH_RATE_LIMIT_PER_MINUTE = normalLimit;
    await ctx.app.close();
  });

  it('refuses login attempts past the limit with 429 and a retry hint', async () => {
    for (let attempt = 0; attempt < 3; attempt++) await attemptLogin().expect(401);

    const response = await attemptLogin().expect(429);

    expect(response.body.message).toBe('Too many attempts. Wait a minute and try again.');
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('does not limit the rest of the API', async () => {
    for (let attempt = 0; attempt < 5; attempt++) await api().get('/api/health').expect(200);
  });
});
