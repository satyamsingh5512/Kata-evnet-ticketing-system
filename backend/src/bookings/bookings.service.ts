import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { publicEventFields } from '../events/events.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { type BookableEvent, calculateTotalInCents, findBookingBlocker } from './booking-rules.js';

export const publicBookingFields = {
  id: true,
  eventId: true,
  tickets: true,
  totalInCents: true,
  status: true,
  bookedAt: true,
} as const;

interface BookingRequest {
  userId: string;
  eventId: string;
  tickets: number;
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  findForUser(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      select: { ...publicBookingFields, event: { select: publicEventFields } },
    });
  }

  book({ userId, eventId, tickets }: BookingRequest) {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();

      // One conditional UPDATE takes the seats. Postgres locks the event row, so concurrent
      // bookings queue up and each one re-checks the WHERE against the latest seat count.
      const { count } = await tx.event.updateMany({
        where: { id: eventId, startsAt: { gt: now }, seatsAvailable: { gte: tickets } },
        data: { seatsAvailable: { decrement: tickets } },
      });

      if (count === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        throw explainRejectedBooking(event, tickets, now);
      }

      // Read inside the same transaction while the row is still locked, so the total uses
      // the price at the moment the seats were taken.
      const { priceInCents } = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      return tx.booking.create({
        data: { userId, eventId, tickets, totalInCents: calculateTotalInCents(priceInCents, tickets) },
        select: publicBookingFields,
      });
    });
  }
}

function explainRejectedBooking(event: BookableEvent | null, tickets: number, now: Date) {
  switch (findBookingBlocker(event, tickets, now)) {
    case 'EVENT_NOT_FOUND':
      return new NotFoundException('Event not found');
    case 'EVENT_STARTED':
      return new ConflictException('This event has already started');
    case 'NOT_ENOUGH_SEATS':
      return new ConflictException(describeSeatsLeft(event!.seatsAvailable));
    default:
      // Seats were added between the failed update and this read. Rare, and safe to retry.
      return new ConflictException('Seats changed while booking, please try again');
  }
}

function describeSeatsLeft(seats: number): string {
  if (seats === 0) return 'This event is sold out';
  return seats === 1 ? 'Only 1 seat is left for this event' : `Only ${seats} seats are left for this event`;
}
