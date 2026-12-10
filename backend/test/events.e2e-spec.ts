import request from 'supertest';
import { createUser, hoursFromNow, resetState, seedEvent, startTestApp, TestContext, TestUser } from './helpers.js';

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
    await resetState(ctx);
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

      expect(response.body).toMatchObject({ total: 5, isTotalCapped: false, page: 2, pageSize: 2 });
      expect(response.body.items.map((event: { name: string }) => event.name)).toEqual(['Show 3', 'Show 4']);
    });

    it('stops counting at 1,000 and says the total is capped', async () => {
      const start = hoursFromNow(1).getTime();
      await ctx.prisma.event.createMany({
        data: Array.from({ length: 1001 }, (_, index) => ({
          code: `BULK-${index}`,
          name: `Bulk ${index}`,
          venue: 'Hall',
          category: 'CONCERT' as const,
          startsAt: new Date(start + index * 60_000),
          priceInCents: 100,
          seatsAvailable: 10,
        })),
      });

      const response = await api().get('/api/events').set('Authorization', customer.authHeader).expect(200);

      expect(response.body).toMatchObject({ total: 1000, isTotalCapped: true });
      expect(response.body.items).toHaveLength(20);
    });

    it('rejects a page size above 50', async () => {
      await api().get('/api/events?pageSize=51').set('Authorization', customer.authHeader).expect(400);
    });
  });

  describe('GET /api/events/search', () => {
    const search = (query: string) =>
      api().get(`/api/events/search?${query}`).set('Authorization', customer.authHeader);
    const names = (body: { items: { name: string }[] }) => body.items.map((event) => event.name).sort();

    beforeEach(async () => {
      await seedEvent(ctx, {
        name: 'Rock Night',
        venue: 'Phoenix Arena, Pune',
        category: 'CONCERT',
        startsAt: hoursFromNow(24),
        priceInCents: 150000,
      });
      await seedEvent(ctx, {
        name: 'Jazz by the Bay',
        venue: 'NCPA, Mumbai',
        category: 'CONCERT',
        startsAt: hoursFromNow(24 * 10),
        priceInCents: 80000,
      });
      await seedEvent(ctx, {
        name: 'DevConf',
        venue: 'Phoenix Arena, Pune',
        category: 'CONFERENCE',
        startsAt: hoursFromNow(24 * 20),
        priceInCents: 300000,
      });
      await seedEvent(ctx, { name: 'Old Rock Show', startsAt: hoursFromNow(-24) });
    });

    it('finds events by part of the name, ignoring case', async () => {
      const response = await search('name=ROCK').expect(200);

      expect(names(response.body)).toEqual(['Rock Night']);
    });

    it('filters by venue', async () => {
      const response = await search('venue=phoenix').expect(200);

      expect(names(response.body)).toEqual(['DevConf', 'Rock Night']);
    });

    it('filters by category', async () => {
      const response = await search('category=CONFERENCE').expect(200);

      expect(names(response.body)).toEqual(['DevConf']);
    });

    it('filters by a start date range', async () => {
      const from = hoursFromNow(24 * 5).toISOString();
      const to = hoursFromNow(24 * 15).toISOString();

      const response = await search(`from=${from}&to=${to}`).expect(200);

      expect(names(response.body)).toEqual(['Jazz by the Bay']);
    });

    it('filters by a price range', async () => {
      const response = await search('minPriceInCents=100000&maxPriceInCents=200000').expect(200);

      expect(names(response.body)).toEqual(['Rock Night']);
    });

    it('combines filters so every result matches all of them', async () => {
      const response = await search('venue=phoenix&category=CONCERT').expect(200);

      expect(names(response.body)).toEqual(['Rock Night']);
    });

    it.each([
      ['an unknown category', 'category=OPERA'],
      ['a min price above the max price', 'minPriceInCents=500&maxPriceInCents=100'],
      ['a from date after the to date', `from=${hoursFromNow(48).toISOString()}&to=${hoursFromNow(24).toISOString()}`],
      ['a date that is not a date', 'from=yesterday'],
    ])('rejects %s', async (_case, query) => {
      const response = await search(query).expect(400);

      expect(response.body.message).toEqual(expect.any(String));
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update the event details', async () => {
      const event = await seedEvent(ctx, { code: 'OLD-1', name: 'Old name' });
      const newStart = hoursFromNow(100).toISOString();

      const response = await api()
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin.authHeader)
        .send({ code: 'new-1', name: 'New name', venue: 'New venue', category: 'THEATRE', startsAt: newStart, priceInCents: 999 })
        .expect(200);

      expect(response.body).toMatchObject({
        id: event.id,
        code: 'NEW-1',
        name: 'New name',
        venue: 'New venue',
        category: 'THEATRE',
        startsAt: newStart,
        priceInCents: 999,
        seatsAvailable: event.seatsAvailable,
      });
    });

    it('allows a partial update that keeps the event code', async () => {
      const event = await seedEvent(ctx, { code: 'KEEP-1' });

      const response = await api()
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin.authHeader)
        .send({ code: 'KEEP-1', name: 'Renamed' })
        .expect(200);

      expect(response.body).toMatchObject({ code: 'KEEP-1', name: 'Renamed', venue: event.venue });
    });

    it('rejects a code that another event already uses', async () => {
      await seedEvent(ctx, { code: 'TAKEN-1' });
      const event = await seedEvent(ctx, { code: 'MINE-1' });

      const response = await api()
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin.authHeader)
        .send({ code: 'taken-1' })
        .expect(409);

      expect(response.body.message).toBe('Event code TAKEN-1 is already in use');
    });

    it('does not allow seats to be changed through an update', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 10 });

      await api()
        .put(`/api/events/${event.id}`)
        .set('Authorization', admin.authHeader)
        .send({ seatsAvailable: 500 })
        .expect(400);

      const stored = await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(stored.seatsAvailable).toBe(10);
    });

    it('does not let a normal user update an event', async () => {
      const event = await seedEvent(ctx);

      await api().put(`/api/events/${event.id}`).set('Authorization', customer.authHeader).send({ name: 'Hacked' }).expect(403);
    });

    it('returns not found for an unknown event', async () => {
      const response = await api()
        .put('/api/events/00000000-0000-0000-0000-000000000000')
        .set('Authorization', admin.authHeader)
        .send({ name: 'Ghost' })
        .expect(404);

      expect(response.body.message).toBe('Event not found');
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event with no bookings', async () => {
      const event = await seedEvent(ctx);

      await api().delete(`/api/events/${event.id}`).set('Authorization', admin.authHeader).expect(204);

      expect(await ctx.prisma.event.count()).toBe(0);
    });

    it('rejects deleting an event that has confirmed bookings', async () => {
      const event = await seedEvent(ctx);
      await ctx.prisma.booking.create({
        data: { userId: customer.id, eventId: event.id, tickets: 2, totalInCents: 1000 },
      });

      const response = await api().delete(`/api/events/${event.id}`).set('Authorization', admin.authHeader).expect(409);

      expect(response.body.message).toBe('This event has confirmed bookings and cannot be deleted');
      expect(await ctx.prisma.event.count()).toBe(1);
    });

    it('deletes an event whose bookings were all cancelled', async () => {
      const event = await seedEvent(ctx);
      await ctx.prisma.booking.create({
        data: { userId: customer.id, eventId: event.id, tickets: 2, totalInCents: 1000, status: 'CANCELLED' },
      });

      await api().delete(`/api/events/${event.id}`).set('Authorization', admin.authHeader).expect(204);

      expect(await ctx.prisma.event.count()).toBe(0);
    });

    it('does not let a normal user delete an event', async () => {
      const event = await seedEvent(ctx);

      await api().delete(`/api/events/${event.id}`).set('Authorization', customer.authHeader).expect(403);
      expect(await ctx.prisma.event.count()).toBe(1);
    });

    it('returns not found for an unknown event', async () => {
      const response = await api()
        .delete('/api/events/00000000-0000-0000-0000-000000000000')
        .set('Authorization', admin.authHeader)
        .expect(404);

      expect(response.body.message).toBe('Event not found');
    });
  });

  describe('event list caching', () => {
    const listNames = async () => {
      const response = await api().get('/api/events').set('Authorization', customer.authHeader).expect(200);
      return response.body.items.map((event: { name: string }) => event.name);
    };

    it('serves a repeated list from cache, so rows written behind the API appear only after an admin change', async () => {
      await seedEvent(ctx, { name: 'First', startsAt: hoursFromNow(1) });
      expect(await listNames()).toEqual(['First']);

      // Written straight to the database, as another API instance would.
      await seedEvent(ctx, { name: 'Second', startsAt: hoursFromNow(2) });
      expect(await listNames()).toEqual(['First']);

      await api()
        .post('/api/events')
        .set('Authorization', admin.authHeader)
        .send(eventInput({ code: 'THIRD-1', name: 'Third', startsAt: hoursFromNow(3).toISOString() }))
        .expect(201);
      expect(await listNames()).toEqual(['First', 'Second', 'Third']);
    });

    it('always shows the current seats, even on a cached page', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 10 });
      await listNames();

      await api().post(`/api/events/${event.id}/book`).set('Authorization', customer.authHeader).send({ tickets: 3 }).expect(201);

      const response = await api().get('/api/events').set('Authorization', customer.authHeader).expect(200);
      expect(response.body.items[0].seatsAvailable).toBe(7);
    });

    it('drops an event deleted elsewhere from a cached page', async () => {
      await seedEvent(ctx, { name: 'Stays', startsAt: hoursFromNow(1) });
      const removed = await seedEvent(ctx, { name: 'Removed', startsAt: hoursFromNow(2) });
      expect(await listNames()).toEqual(['Stays', 'Removed']);

      await ctx.prisma.event.delete({ where: { id: removed.id } });

      expect(await listNames()).toEqual(['Stays']);
    });

    it('counts a search once and reuses that total on every page', async () => {
      for (let hour = 1; hour <= 3; hour++) await seedEvent(ctx, { startsAt: hoursFromNow(hour) });
      const page = (number: number) =>
        api().get(`/api/events?page=${number}&pageSize=2`).set('Authorization', customer.authHeader).expect(200);
      expect((await page(1)).body.total).toBe(3);

      // Written behind the API: a fresh count would say 4.
      await seedEvent(ctx, { startsAt: hoursFromNow(4) });

      expect((await page(2)).body.total).toBe(3);
    });

    it('shows an admin edit on the next request', async () => {
      const event = await seedEvent(ctx, { name: 'Before' });
      expect(await listNames()).toEqual(['Before']);

      await api().put(`/api/events/${event.id}`).set('Authorization', admin.authHeader).send({ name: 'After' }).expect(200);

      expect(await listNames()).toEqual(['After']);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    const addSeats = (eventId: string, body: object, user = admin) =>
      api().post(`/api/events/${eventId}/add-seats`).set('Authorization', user.authHeader).send(body);

    it('lets an admin add seats to an event', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 10 });

      const response = await addSeats(event.id, { seats: 50 }).expect(200);

      expect(response.body).toMatchObject({ id: event.id, seatsAvailable: 60 });
    });

    it('reopens a sold-out event', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 0 });

      const response = await addSeats(event.id, { seats: 5 }).expect(200);

      expect(response.body.seatsAvailable).toBe(5);
    });

    it.each([
      ['zero seats', { seats: 0 }],
      ['a fraction', { seats: 2.5 }],
      ['a negative number', { seats: -10 }],
      ['no seat count', {}],
    ])('rejects %s', async (_case, body) => {
      const event = await seedEvent(ctx, { seatsAvailable: 10 });

      const response = await addSeats(event.id, body).expect(400);

      expect(response.body.message).toMatch(/seats/);
      expect((await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(10);
    });

    it('does not let a normal user add seats', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 10 });

      await addSeats(event.id, { seats: 5 }, customer).expect(403);
    });

    it('returns not found for an unknown event', async () => {
      const response = await addSeats('00000000-0000-0000-0000-000000000000', { seats: 5 }).expect(404);

      expect(response.body.message).toBe('Event not found');
    });
  });
});
