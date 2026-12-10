import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { publicEventFields } from '../events/event.fields.js';
import type { BookingStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { type BookableEvent, findBookingBlocker } from './booking-rules.js';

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

interface BookingRow {
  id: string;
  eventId: string;
  tickets: number;
  totalInCents: number;
  status: BookingStatus;
  bookedAt: Date;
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

  async book({ userId, eventId, tickets }: BookingRequest) {
    // One statement takes the seats and records the booking. Postgres locks the event row for
    // just this statement, so bookings on a busy event queue for one round trip each instead of
    // a whole interactive transaction. Each queued booking re-checks seats_available >= tickets
    // against the latest count, so it can never oversell. The total uses the price on the row
    // at the moment the seats were taken.
    // Timestamps are stored as UTC without a time zone (Prisma's convention), so "now" must be
    // UTC too; plain now() would use the database session's zone.
    const [booking] = await this.prisma.$queryRaw<BookingRow[]>`
      WITH clock AS (SELECT now() AT TIME ZONE 'UTC' AS utc_now),
      taken AS (
        UPDATE events
        SET seats_available = seats_available - ${tickets}::int, updated_at = clock.utc_now
        FROM clock
        WHERE id = ${eventId} AND starts_at > clock.utc_now AND seats_available >= ${tickets}::int
        RETURNING events.id, events.price_in_cents
      )
      INSERT INTO bookings (id, user_id, event_id, tickets, total_in_cents, booked_at)
      SELECT gen_random_uuid()::text, ${userId}::text, taken.id, ${tickets}::int, taken.price_in_cents * ${tickets}::int, clock.utc_now
      FROM taken, clock
      RETURNING id, event_id AS "eventId", tickets, total_in_cents AS "totalInCents", status, booked_at AS "bookedAt"`;
    if (booking) return booking;

    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    throw explainRejectedBooking(event, tickets, new Date());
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
