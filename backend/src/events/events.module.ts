import { Module } from '@nestjs/common';
import { EventListCache } from './event-list-cache.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
  controllers: [EventsController],
  providers: [EventsService, EventListCache],
  exports: [EventsService],
})
export class EventsModule {}
