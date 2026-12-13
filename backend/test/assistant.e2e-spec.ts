import request from 'supertest';
import { ASSISTANT_GATEWAY, type AssistantGateway } from '../src/assistant/assistant.gateway.js';
import { modelCall, modelText } from '../src/assistant/assistant.test-helpers.js';
import { createUser, resetState, seedEvent, startTestApp, type TestContext, type TestUser } from './helpers.js';

describe('Booking assistant API', () => {
  let ctx: TestContext;
  let customer: TestUser;
  let gateway: AssistantGateway;
  const api = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await startTestApp();
    gateway = ctx.app.get(ASSISTANT_GATEWAY);
  });

  beforeEach(async () => {
    await resetState(ctx);
    customer = await createUser(ctx);
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('requires login for assistant messages', async () => {
    await api().post('/api/assistant/messages').send({ message: 'Find concerts' }).expect(401);
  });

  it('prepares a proposal without changing seats or creating a booking', async () => {
    const event = await seedEvent(ctx, { seatsAvailable: 5, priceInCents: 90000 });
    vi.spyOn(gateway, 'complete')
      .mockResolvedValueOnce(modelCall('propose_booking', { eventId: event.id, tickets: 2 }))
      .mockResolvedValueOnce(modelText('Review this booking before you confirm.'));

    const response = await api()
      .post('/api/assistant/messages')
      .set('Authorization', customer.authHeader)
      .send({ message: 'Book two tickets', history: [] })
      .expect(201);

    expect(response.body.bookingProposal).toMatchObject({ tickets: 2, totalInCents: 180000, event: { id: event.id } });
    expect(await ctx.prisma.booking.count()).toBe(0);
    expect((await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(5);
  });

  it('books only through the explicit confirmation endpoint', async () => {
    const event = await seedEvent(ctx, { seatsAvailable: 5, priceInCents: 90000 });

    const response = await api()
      .post('/api/assistant/bookings/confirm')
      .set('Authorization', customer.authHeader)
      .send({ eventId: event.id, tickets: 2 })
      .expect(201);

    expect(response.body).toMatchObject({ eventId: event.id, tickets: 2, totalInCents: 180000, status: 'CONFIRMED' });
    expect((await ctx.prisma.booking.findUniqueOrThrow({ where: { id: response.body.id } })).userId).toBe(customer.id);
    expect((await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(3);
  });

  it('shows only the caller bookings and proposes a cancellation without cancelling', async () => {
    const event = await seedEvent(ctx, { seatsAvailable: 10, priceInCents: 50000 });
    const otherCustomer = await createUser(ctx);
    const own = await api()
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', customer.authHeader)
      .send({ tickets: 2 })
      .expect(201);
    await api().post(`/api/events/${event.id}/book`).set('Authorization', otherCustomer.authHeader).send({ tickets: 3 }).expect(201);

    vi.spyOn(gateway, 'complete')
      .mockResolvedValueOnce(modelCall('list_my_bookings', {}))
      .mockResolvedValueOnce(modelCall('propose_cancellation', { bookingId: own.body.id }))
      .mockResolvedValueOnce(modelText('Press Confirm cancellation to cancel it.'));

    const response = await api()
      .post('/api/assistant/messages')
      .set('Authorization', customer.authHeader)
      .send({ message: 'Cancel my booking', history: [] })
      .expect(201);

    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0]).toMatchObject({ id: own.body.id, tickets: 2, status: 'CONFIRMED' });
    expect(response.body.cancellationProposal).toMatchObject({ booking: { id: own.body.id } });
    expect((await ctx.prisma.booking.findUniqueOrThrow({ where: { id: own.body.id } })).status).toBe('CONFIRMED');
    expect((await ctx.prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable).toBe(5);
  });

  it('will not propose cancelling another customer booking', async () => {
    const event = await seedEvent(ctx, { seatsAvailable: 10 });
    const otherCustomer = await createUser(ctx);
    const theirs = await api()
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', otherCustomer.authHeader)
      .send({ tickets: 1 })
      .expect(201);
    const complete = vi
      .spyOn(gateway, 'complete')
      .mockResolvedValueOnce(modelCall('propose_cancellation', { bookingId: theirs.body.id }))
      .mockResolvedValueOnce(modelText('I could not find that booking.'));

    const response = await api()
      .post('/api/assistant/messages')
      .set('Authorization', customer.authHeader)
      .send({ message: `Cancel booking ${theirs.body.id}`, history: [] })
      .expect(201);

    expect(response.body.cancellationProposal).toBeUndefined();
    expect(complete.mock.calls[1][0].turns.at(-1)).toMatchObject({
      role: 'tool',
      results: [{ response: { error: 'Booking not found' } }],
    });
  });

  it('validates message size and confirmation input at the boundary', async () => {
    await api()
      .post('/api/assistant/messages')
      .set('Authorization', customer.authHeader)
      .send({ message: 'x'.repeat(2001) })
      .expect(400);

    await api()
      .post('/api/assistant/bookings/confirm')
      .set('Authorization', customer.authHeader)
      .send({ eventId: 'not-an-id', tickets: 0 })
      .expect(400);
  });
});
