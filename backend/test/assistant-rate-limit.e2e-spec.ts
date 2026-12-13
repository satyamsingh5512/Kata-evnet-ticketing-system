import request from 'supertest';
import { ASSISTANT_GATEWAY, type AssistantGateway } from '../src/assistant/assistant.gateway.js';
import { modelText } from '../src/assistant/assistant.test-helpers.js';
import { createUser, resetState, startTestApp, type TestContext, type TestUser } from './helpers.js';

describe('Assistant rate limiting', () => {
  let ctx: TestContext;
  let customer: TestUser;
  const originalLimit = process.env.ASSISTANT_RATE_LIMIT_PER_MINUTE;

  beforeAll(async () => {
    process.env.ASSISTANT_RATE_LIMIT_PER_MINUTE = '2';
    ctx = await startTestApp();
    // User emails restart per file, so clear rows another file may have left behind first.
    await resetState(ctx);
    customer = await createUser(ctx);
    vi.spyOn(ctx.app.get<AssistantGateway>(ASSISTANT_GATEWAY), 'complete').mockResolvedValue(modelText('Here to help.'));
  });

  afterAll(async () => {
    process.env.ASSISTANT_RATE_LIMIT_PER_MINUTE = originalLimit;
    await ctx.app.close();
  });

  it('limits costly Gemini messages and returns a retry time', async () => {
    const send = () =>
      request(ctx.app.getHttpServer())
        .post('/api/assistant/messages')
        .set('Authorization', customer.authHeader)
        .send({ message: 'Find concerts' });

    await send().expect(201);
    await send().expect(201);
    const response = await send().expect(429);

    expect(response.body.message).toBe('Too many assistant requests. Wait a minute and try again.');
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
  });
});
