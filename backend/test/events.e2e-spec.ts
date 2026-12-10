import request from 'supertest';
import { createUser, hoursFromNow, resetDatabase, seedEvent, startTestApp, TestContext, TestUser } from './helpers.js';

function eventInput(overrides: Record<string, unknown> = {}) {
  return {
    code: 'ROCK-01',
    name: 'Rock Night',
    venue: 'Phoenix Arena, Pune',
    category: 'CONCERT',
    startsAt: hoursFromNow(48).toISOString(),
    priceInCents: 150000,
    seatsAvailable: 100,
    ...overrides,
  };
}

describe('Events', () => {
  let ctx: TestContext;
  let admin: TestUser;
  let customer: TestUser;
  const api = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
    admin = await createUser(ctx, 'ADMIN');
    customer = await createUser(ctx, 'USER');
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const input = eventInput();

      const response = await api().post('/api/events').set('Authorization', admin.authHeader).send(input).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        code: 'ROCK-01',
        name: 'Rock Night',
        venue: 'Phoenix Arena, Pune',
        category: 'CONCERT',
        startsAt: input.startsAt,
        priceInCents: 150000,
        seatsAvailable: 100,
      });
    });

    it('stores the event code in upper case', async () => {
      const response = await api()
        .post('/api/events')
        .set('Authorization', admin.authHeader)
        .send(eventInput({ code: 'jazz-7' }))
        .expect(201);

      expect(response.body.code).toBe('JAZZ-7');
    });

    it('does not let a normal user create an event', async () => {
      const response = await api()
        .post('/api/events')
        .set('Authorization', customer.authHeader)
        .send(eventInput())
        .expect(403);

      expect(response.body.message).toBe('Only admins can do this');
      expect(await ctx.prisma.event.count()).toBe(0);
    });

    it('rejects a code that is already used, ignoring case', async () => {
      await api().post('/api/events').set('Authorization', admin.authHeader).send(eventInput()).expect(201);

      const response = await api()
        .post('/api/events')
        .set('Authorization', admin.authHeader)
        .send(eventInput({ code: 'rock-01', name: 'Another show' }))
        .expect(409);

      expect(response.body.message).toBe('Event code ROCK-01 is already in use');
    });

    it('creates exactly one event when two admins send the same code at once', async () => {
      const responses = await Promise.all([
        api().post('/api/events').set('Authorization', admin.authHeader).send(eventInput()),
        api().post('/api/events').set('Authorization', admin.authHeader).send(eventInput()),
      ]);

      expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
      expect(await ctx.prisma.event.count()).toBe(1);
    });

    it.each([
      ['a missing name', { name: undefined }],
      ['an unknown category', { category: 'OPERA' }],
      ['a negative price', { priceInCents: -1 }],
      ['a price that is not a whole number', { priceInCents: 10.5 }],
      ['negative seats', { seatsAvailable: -5 }],
      ['seats that are not a whole number', { seatsAvailable: 2.5 }],
      ['a start time in the past', { startsAt: hoursFromNow(-1).toISOString() }],
      ['a start time that is not a date', { startsAt: 'next friday' }],
      ['a code with spaces', { code: 'ROCK 01' }],
    ])('rejects %s', async (_case, override) => {
      const response = await api()
        .post('/api/events')
        .set('Authorization', admin.authHeader)
        .send(eventInput(override))
        .expect(400);

      expect(response.body.message).toEqual(expect.any(String));
    });
  });

  describe('GET /api/events', () => {
    it('lists upcoming events soonest first and hides events that already started', async () => {
      await seedEvent(ctx, { name: 'Later', startsAt: hoursFromNow(72) });
      await seedEvent(ctx, { name: 'Already started', startsAt: hoursFromNow(-1) });
      await seedEvent(ctx, { name: 'Sooner', startsAt: hoursFromNow(2) });

      const response = await api().get('/api/events').set('Authorization', customer.authHeader).expect(200);

      expect(response.body.items.map((event: { name: string }) => event.name)).toEqual(['Sooner', 'Later']);
      expect(response.body.total).toBe(2);
    });

    it('returns the requested page and the total count', async () => {
      for (let hour = 1; hour <= 5; hour++) {
        await seedEvent(ctx, { name: `Show ${hour}`, startsAt: hoursFromNow(hour) });
      }

      const response = await api()
        .get('/api/events?page=2&pageSize=2')
        .set('Authorization', customer.authHeader)
        .expect(200);

      expect(response.body).toMatchObject({ total: 5, page: 2, pageSize: 2 });
      expect(response.body.items.map((event: { name: string }) => event.name)).toEqual(['Show 3', 'Show 4']);
    });

    it('rejects a page size above 50', async () => {
      await api().get('/api/events?pageSize=51').set('Authorization', customer.authHeader).expect(400);
    });
  });
});
