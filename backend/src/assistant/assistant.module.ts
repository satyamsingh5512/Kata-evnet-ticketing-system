import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module.js';
import { EventsModule } from '../events/events.module.js';
import { ASSISTANT_GATEWAY } from './assistant.gateway.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';
import { GeminiGateway } from './gemini.gateway.js';

@Module({
  imports: [EventsModule, BookingsModule],
  controllers: [AssistantController],
  providers: [AssistantService, { provide: ASSISTANT_GATEWAY, useClass: GeminiGateway }],
})
export class AssistantModule {}
