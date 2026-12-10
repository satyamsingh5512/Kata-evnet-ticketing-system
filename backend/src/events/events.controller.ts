import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { AdminOnly } from '../auth/admin.guard.js';
import {
  type CreateEventInput,
  createEventSchema,
  type EventSearch,
  eventSearchSchema,
  type UpdateEventInput,
  updateEventSchema,
} from './event.schemas.js';
import { EventsService } from './events.service.js';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  findUpcoming(@Query({ schema: eventSearchSchema }) search: EventSearch) {
    return this.eventsService.findUpcoming(search);
  }

  // Declared before any `:id` route so Express does not read "search" as an id.
  @Get('search')
  search(@Query({ schema: eventSearchSchema }) search: EventSearch) {
    return this.eventsService.findUpcoming(search);
  }

  @Post()
  @AdminOnly()
  create(@Body({ schema: createEventSchema }) input: CreateEventInput) {
    return this.eventsService.create(input);
  }

  @Put(':id')
  @AdminOnly()
  update(@Param('id') id: string, @Body({ schema: updateEventSchema }) input: UpdateEventInput) {
    return this.eventsService.update(id, input);
  }

  @Delete(':id')
  @AdminOnly()
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }
}
