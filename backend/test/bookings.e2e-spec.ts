import request from 'supertest';
import { createUser, hoursFromNow, resetState, seedEvent, startTestApp, TestContext, TestUser } from './helpers.js';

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
    await resetState(ctx);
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
      expect(Math.abs(stored.bookedAt.getTime() - Date.now())).toBeLessThan(5_000);
      expect(Math.abs(new Date(response.body.bookedAt).getTime() - Date.now())).toBeLessThan(5_000);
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

  describe('GET /api/bookings/me', () => {
    it('lists the user’s bookings newest first with the event details', async () => {
      const concert = await seedEvent(ctx, { name: 'Concert' });
      const play = await seedEvent(ctx, { name: 'Play' });
      await ctx.prisma.booking.create({
        data: { userId: customer.id, eventId: concert.id, tickets: 1, totalInCents: 500, bookedAt: hoursFromNow(-2) },
      });
      await ctx.prisma.booking.create({
        data: { userId: customer.id, eventId: play.id, tickets: 2, totalInCents: 900, bookedAt: hoursFromNow(-1) },
      });

      const response = await api().get('/api/bookings/me').set('Authorization', customer.authHeader).expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toEqual({
        id: expect.any(String),
        eventId: play.id,
        tickets: 2,
        totalInCents: 900,
        status: 'CONFIRMED',
        bookedAt: expect.any(String),
        event: {
          id: play.id,
          code: play.code,
          name: 'Play',
          venue: play.venue,
          category: play.category,
          startsAt: play.startsAt.toISOString(),
          priceInCents: play.priceInCents,
          seatsAvailable: play.seatsAvailable,
        },
      });
      expect(response.body[1].event.name).toBe('Concert');
    });

    it('never includes another user’s bookings', async () => {
      const someoneElse = await createUser(ctx, 'USER');
      const event = await seedEvent(ctx);
      await ctx.prisma.booking.create({
        data: { userId: someoneElse.id, eventId: event.id, tickets: 1, totalInCents: 500 },
      });

      const response = await api().get('/api/bookings/me').set('Authorization', customer.authHeader).expect(200);

      expect(response.body).toEqual([]);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    const cancel = (bookingId: string, user = customer) =>
      api().post(`/api/bookings/${bookingId}/cancel`).set('Authorization', user.authHeader);

    async function bookedEvent(options: { seatsAvailable: number; tickets: number; startsAt?: Date }) {
      const event = await seedEvent(ctx, {
        seatsAvailable: options.seatsAvailable,
        startsAt: options.startsAt ?? hoursFromNow(24),
      });
      const booking = await ctx.prisma.booking.create({
        data: { userId: customer.id, eventId: event.id, tickets: options.tickets, totalInCents: 1000 },
      });
      return { event, booking };
    }

    it('cancels the booking and returns its tickets to the event', async () => {
      const { event, booking } = await bookedEvent({ seatsAvailable: 8, tickets: 2 });

      const response = await cancel(booking.id).expect(200);

      expect(response.body).toMatchObject({ id: booking.id, status: 'CANCELLED', tickets: 2 });
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it('keeps the cancelled booking on record', async () => {
      const { booking } = await bookedEvent({ seatsAvailable: 8, tickets: 2 });

      await cancel(booking.id).expect(200);

      const stored = await ctx.prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
      expect(stored.status).toBe('CANCELLED');
      expect(stored.cancelledAt).toBeInstanceOf(Date);
    });

    it('does not let another user cancel the booking', async () => {
      const { event, booking } = await bookedEvent({ seatsAvailable: 8, tickets: 2 });
      const someoneElse = await createUser(ctx, 'USER');

      const response = await cancel(booking.id, someoneElse).expect(404);

      expect(response.body.message).toBe('Booking not found');
      expect(await seatsLeft(event.id)).toBe(8);
    });

    it('does not let an admin cancel someone else’s booking', async () => {
      const { booking } = await bookedEvent({ seatsAvailable: 8, tickets: 2 });
      const admin = await createUser(ctx, 'ADMIN');

      const response = await cancel(booking.id, admin).expect(404);

      expect(response.body.message).toBe('Booking not found');
    });

    it('rejects cancelling the same booking twice', async () => {
      const { event, booking } = await bookedEvent({ seatsAvailable: 8, tickets: 2 });
      await cancel(booking.id).expect(200);

      const response = await cancel(booking.id).expect(409);

      expect(response.body.message).toBe('This booking is already cancelled');
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it('returns the seats only once when two cancel requests arrive together', async () => {
      const { event, booking } = await bookedEvent({ seatsAvailable: 8, tickets: 2 });

      const responses = await Promise.all([cancel(booking.id), cancel(booking.id), cancel(booking.id)]);

      expect(responses.map((response) => response.status).sort()).toEqual([200, 409, 409]);
      expect(await seatsLeft(event.id)).toBe(10);
    });

    it('rejects cancelling a booking for an event that has started', async () => {
      const { event, booking } = await bookedEvent({ seatsAvailable: 8, tickets: 2, startsAt: hoursFromNow(-1) });

      const response = await cancel(booking.id).expect(409);

      expect(response.body.message).toBe('This event has already started, so the booking cannot be cancelled');
      expect(await seatsLeft(event.id)).toBe(8);
    });

    it('returns not found for an unknown booking', async () => {
      const response = await cancel('00000000-0000-0000-0000-000000000000').expect(404);

      expect(response.body.message).toBe('Booking not found');
    });
  });
});
