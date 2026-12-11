import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { BookingsModule } from '../bookings/bookings.module.js';
import { EventsModule } from '../events/events.module.js';
import { ASSISTANT_GATEWAY } from './assistant.gateway.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';
import { GeminiGateway } from './gemini.gateway.js';

@Module({
  imports: [
    EventsModule,
    BookingsModule,
    ThrottlerModule.forRootAsync({
      useFactory: () => ({
        throttlers: [{ ttl: 60_000, limit: Number(process.env.ASSISTANT_RATE_LIMIT_PER_MINUTE ?? 20) }],
        errorMessage: 'Too many assistant requests. Wait a minute and try again.',
      }),
    }),
  ],
  controllers: [AssistantController],
  providers: [AssistantService, { provide: ASSISTANT_GATEWAY, useClass: GeminiGateway }],
})
export class AssistantModule {}
