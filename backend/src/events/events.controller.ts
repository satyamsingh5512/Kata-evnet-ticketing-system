import { Body, Controller, Get, Post } from '@nestjs/common';
import { AdminOnly } from '../auth/admin.guard.js';
import { type CreateEventInput, createEventSchema } from './event.schemas.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  findUpcoming() {
    return { items: [], total: 0, page: 1, pageSize: 20 };
  }

  @Post()
  @AdminOnly()
  create(@Body({ schema: createEventSchema }) input: CreateEventInput) {
    return this.eventsService.create(input);
  }
}
