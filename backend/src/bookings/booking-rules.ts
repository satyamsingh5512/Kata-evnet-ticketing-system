// Pure booking rules: no Nest, no Prisma, so they can be unit tested on their own.

export type BookingBlocker = 'EVENT_NOT_FOUND' | 'EVENT_STARTED' | 'NOT_ENOUGH_SEATS';

export interface BookableEvent {
  startsAt: Date;
  seatsAvailable: number;
}

export function calculateTotalInCents(priceInCents: number, tickets: number): number {
  return priceInCents * tickets;
}

export function findBookingBlocker(event: BookableEvent | null, tickets: number, now: Date): BookingBlocker | null {
  if (!event) return 'EVENT_NOT_FOUND';
  if (event.startsAt <= now) return 'EVENT_STARTED';
  if (tickets > event.seatsAvailable) return 'NOT_ENOUGH_SEATS';
  return null;
}
