import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { AdminOnly } from '../auth/admin.guard.js';
import { type CreateEventInput, createEventSchema, type EventSearch, eventSearchSchema } from './event.schemas.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  findUpcoming(@Query({ schema: eventSearchSchema }) search: EventSearch) {
    return this.eventsService.findUpcoming(search);
  }

  @Get('search')
  search(@Query({ schema: eventSearchSchema }) search: EventSearch) {
    return this.eventsService.findUpcoming(search);
  }

  @Post()
  @AdminOnly()
  create(@Body({ schema: createEventSchema }) input: CreateEventInput) {
    return this.eventsService.create(input);
  }
}
