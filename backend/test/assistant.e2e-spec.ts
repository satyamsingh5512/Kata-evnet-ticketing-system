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
