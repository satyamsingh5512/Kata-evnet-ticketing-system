import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { publicEventFields } from '../events/events.service.js';
import type { BookingStatus } from '../generated/prisma/client.js';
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

interface CancellationRequest {
  userId: string;
  bookingId: string;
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

  cancel({ userId, bookingId }: CancellationRequest) {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();

      // Same idea as booking: one conditional UPDATE. A second cancel waits on the row lock,
      // then finds the status is no longer CONFIRMED and updates nothing.
      const { count } = await tx.booking.updateMany({
        where: { id: bookingId, userId, status: 'CONFIRMED', event: { startsAt: { gt: now } } },
        data: { status: 'CANCELLED', cancelledAt: now },
      });

      if (count === 0) {
        const booking = await tx.booking.findFirst({ where: { id: bookingId, userId } });
        throw explainRejectedCancellation(booking);
      }

      const cancelled = await tx.booking.findUniqueOrThrow({ where: { id: bookingId }, select: publicBookingFields });
      await tx.event.update({
        where: { id: cancelled.eventId },
        data: { seatsAvailable: { increment: cancelled.tickets } },
      });
      return cancelled;
    });
  }
}

// Someone else's booking is reported as not found, so ids cannot be probed.
function explainRejectedCancellation(booking: { status: BookingStatus } | null) {
  if (!booking) return new NotFoundException('Booking not found');
  if (booking.status === 'CANCELLED') return new ConflictException('This booking is already cancelled');
  return new ConflictException('This event has already started, so the booking cannot be cancelled');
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
