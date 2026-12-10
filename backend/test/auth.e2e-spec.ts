import request from 'supertest';
import { resetDatabase, startTestApp, TestContext } from './helpers.js';

const validUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'correct-horse' };

describe('Auth', () => {
  let ctx: TestContext;
  const api = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  describe('POST /api/auth/register', () => {
    it('creates a user and returns it without the password', async () => {
      const response = await api().post('/api/auth/register').send(validUser).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'USER',
      });
    });

    it('always creates a USER even when the request asks for ADMIN', async () => {
      const response = await api()
        .post('/api/auth/register')
        .send({ ...validUser, role: 'ADMIN' })
        .expect(201);

      expect(response.body.role).toBe('USER');
    });

    it('rejects an email that is already registered', async () => {
      await api().post('/api/auth/register').send(validUser).expect(201);

      const response = await api().post('/api/auth/register').send(validUser).expect(409);

      expect(response.body.message).toBe('Email is already registered');
    });

    it('treats emails that differ only in case as the same account', async () => {
      await api().post('/api/auth/register').send(validUser).expect(201);

      await api()
        .post('/api/auth/register')
        .send({ ...validUser, email: 'ASHA@Example.com' })
        .expect(409);
    });

    it.each([
      ['an invalid email', { email: 'not-an-email' }],
      ['an empty name', { name: '   ' }],
      ['a password shorter than 8 characters', { password: 'short' }],
      ['a missing password', { password: undefined }],
    ])('rejects %s', async (_case, override) => {
      const response = await api()
        .post('/api/auth/register')
        .send({ ...validUser, ...override })
        .expect(400);

      expect(response.body.message).toEqual(expect.any(String));
    });

    it('never stores the password in plain text', async () => {
      await api().post('/api/auth/register').send(validUser).expect(201);

      const stored = await ctx.prisma.user.findUniqueOrThrow({ where: { email: validUser.email } });
      expect(stored.passwordHash).not.toContain(validUser.password);
      expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
    });
  });
});
