import { Body, Controller, Param, Post } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { type BookTicketsInput, bookTicketsSchema } from './booking.schemas.js';
import { BookingsService } from './bookings.service.js';

@Controller()
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post('events/:id/book')
  book(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') eventId: string,
    @Body({ schema: bookTicketsSchema }) input: BookTicketsInput,
  ) {
    return this.bookingsService.book({ userId: user.id, eventId, tickets: input.tickets });
  }
}
