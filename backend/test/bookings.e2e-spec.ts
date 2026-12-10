import request from 'supertest';
import { createUser, hoursFromNow, resetDatabase, seedEvent, startTestApp, TestContext, TestUser } from './helpers.js';

describe('Bookings', () => {
  let ctx: TestContext;
  let customer: TestUser;
  const api = () => request(ctx.app.getHttpServer());

  const book = (eventId: string, body: unknown, user = customer) =>
    api().post(`/api/events/${eventId}/book`).set('Authorization', user.authHeader).send(body as object);

  const seatsLeft = async (eventId: string) =>
    (await ctx.prisma.event.findUniqueOrThrow({ where: { id: eventId } })).seatsAvailable;

  beforeAll(async () => {
    ctx = await startTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
    customer = await createUser(ctx, 'USER');
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets and reduces the seats available by that number', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 10, priceInCents: 150000 });

      const response = await book(event.id, { tickets: 2 }).expect(201);

      expect(response.body).toEqual({
        id: expect.any(String),
        eventId: event.id,
        tickets: 2,
        totalInCents: 300000,
        status: 'CONFIRMED',
        bookedAt: expect.any(String),
      });
      expect(await seatsLeft(event.id)).toBe(8);
    });

    it('stores the booking against the user who made it', async () => {
      const event = await seedEvent(ctx);

      const response = await book(event.id, { tickets: 1 }).expect(201);

      const stored = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: response.body.id } });
      expect(stored.userId).toBe(customer.id);
      expect(stored.bookedAt.getTime()).toBeLessThanOrEqual(Date.now());
    });

    it('keeps the total at the price paid when the event price changes later', async () => {
      const event = await seedEvent(ctx, { priceInCents: 1000 });
      const response = await book(event.id, { tickets: 3 }).expect(201);

      await ctx.prisma.event.update({ where: { id: event.id }, data: { priceInCents: 9999 } });

      const stored = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: response.body.id } });
      expect(stored.totalInCents).toBe(3000);
    });

    it.each([
      ['zero tickets', { tickets: 0 }],
      ['a negative number', { tickets: -2 }],
      ['a fraction', { tickets: 1.5 }],
      ['a string', { tickets: '2' }],
      ['no ticket count', {}],
    ])('rejects %s and leaves seats unchanged', async (_case, body) => {
      const event = await seedEvent(ctx, { seatsAvailable: 10 });

      const response = await book(event.id, body).expect(400);

      expect(response.body.message).toMatch(/tickets/);
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it('rejects more tickets than seats available and leaves seats unchanged', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 3 });

      const response = await book(event.id, { tickets: 4 }).expect(409);

      expect(response.body.message).toBe('Only 3 seats are left for this event');
      expect(await seatsLeft(event.id)).toBe(3);
      expect(await ctx.prisma.booking.count()).toBe(0);
    });

    it('rejects a booking for an event that has already started', async () => {
      const event = await seedEvent(ctx, { startsAt: hoursFromNow(-1), seatsAvailable: 10 });

      const response = await book(event.id, { tickets: 1 }).expect(409);

      expect(response.body.message).toBe('This event has already started');
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it('returns not found for an unknown event', async () => {
      const response = await book('00000000-0000-0000-0000-000000000000', { tickets: 1 }).expect(404);

      expect(response.body.message).toBe('Event not found');
    });

    it('requires a logged-in user', async () => {
      const event = await seedEvent(ctx);

      await api().post(`/api/events/${event.id}/book`).send({ tickets: 1 }).expect(401);
    });

    it('never oversells when many users book the last seats at the same time', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 10 });
      const buyers = await Promise.all(Array.from({ length: 30 }, () => createUser(ctx, 'USER')));

      const responses = await Promise.all(buyers.map((buyer) => book(event.id, { tickets: 1 }, buyer)));

      const statuses = responses.map((response) => response.status);
      expect(statuses.filter((status) => status === 201)).toHaveLength(10);
      expect(statuses.filter((status) => status === 409)).toHaveLength(20);
      expect(await seatsLeft(event.id)).toBe(0);
      expect(await ctx.prisma.booking.count()).toBe(10);
    });

    it('keeps seats and booked tickets in balance under concurrent multi-ticket bookings', async () => {
      const event = await seedEvent(ctx, { seatsAvailable: 20 });
      const buyers = await Promise.all(Array.from({ length: 12 }, () => createUser(ctx, 'USER')));

      await Promise.all(buyers.map((buyer, index) => book(event.id, { tickets: (index % 3) + 1 }, buyer)));

      const booked = await ctx.prisma.booking.aggregate({ _sum: { tickets: true }, where: { eventId: event.id } });
      const remaining = await seatsLeft(event.id);
      expect(remaining).toBeGreaterThanOrEqual(0);
      expect((booked._sum.tickets ?? 0) + remaining).toBe(20);
    });
  });
});
