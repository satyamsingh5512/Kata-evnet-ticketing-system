import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { resetState, startTestApp, TestContext } from './helpers.js';

const validUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'correct-horse' };

describe('Auth', () => {
  let ctx: TestContext;
  const api = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await resetState(ctx);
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
      expect(stored.passwordHash).toMatch(/^\$scrypt\$/);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await api().post('/api/auth/register').send(validUser).expect(201);
    });

    it('returns an access token and the user profile', async () => {
      const response = await api()
        .post('/api/auth/login')
        .send({ email: validUser.email, password: validUser.password })
        .expect(200);

      expect(response.body).toEqual({
        accessToken: expect.any(String),
        user: { id: expect.any(String), name: 'Asha Rao', email: 'asha@example.com', role: 'USER' },
      });
    });

    it('accepts the email in any case', async () => {
      await api()
        .post('/api/auth/login')
        .send({ email: 'Asha@Example.COM', password: validUser.password })
        .expect(200);
    });

    it('gives the same error for a wrong password and an unknown email', async () => {
      const wrongPassword = await api()
        .post('/api/auth/login')
        .send({ email: validUser.email, password: 'wrong-password' })
        .expect(401);
      const unknownEmail = await api()
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: validUser.password })
        .expect(401);

      expect(wrongPassword.body.message).toBe('Invalid email or password');
      expect(unknownEmail.body.message).toBe('Invalid email or password');
    });

    it('logs in an account with an old bcrypt hash and upgrades it to scrypt', async () => {
      await ctx.prisma.user.create({
        data: { name: 'Old Account', email: 'old@example.com', passwordHash: await bcrypt.hash('old-password', 4) },
      });

      await api().post('/api/auth/login').send({ email: 'old@example.com', password: 'old-password' }).expect(200);

      const stored = await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'old@example.com' } });
      expect(stored.passwordHash).toMatch(/^\$scrypt\$/);
      await api().post('/api/auth/login').send({ email: 'old@example.com', password: 'old-password' }).expect(200);
    });
  });

  describe('protected endpoints', () => {
    it('reject requests without a token', async () => {
      await api().get('/api/events').expect(401);
    });

    it('reject a token signed with another secret', async () => {
      const forged = new JwtService({ secret: 'not-the-real-secret' }).sign({ sub: 'someone', role: 'ADMIN' });

      await api().get('/api/events').set('Authorization', `Bearer ${forged}`).expect(401);
    });

    it('reject an expired token', async () => {
      const expired = new JwtService({ secret: process.env.JWT_SECRET }).sign(
        { sub: 'someone', role: 'USER' },
        { expiresIn: -10 },
      );

      await api().get('/api/events').set('Authorization', `Bearer ${expired}`).expect(401);
    });

    it('accept the token returned by login', async () => {
      await api().post('/api/auth/register').send(validUser).expect(201);
      const login = await api()
        .post('/api/auth/login')
        .send({ email: validUser.email, password: validUser.password })
        .expect(200);

      await api().get('/api/events').set('Authorization', `Bearer ${login.body.accessToken}`).expect(200);
    });
  });
});
