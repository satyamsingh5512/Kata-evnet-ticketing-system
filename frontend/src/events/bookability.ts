import type { TicketedEvent } from '../api/types';

export type BookingBlocker = 'sold-out' | 'started';

export function getBookingBlocker(
  event: Pick<TicketedEvent, 'startsAt' | 'seatsAvailable'>,
  now: Date,
): BookingBlocker | null {
  if (new Date(event.startsAt) <= now) return 'started';
  if (event.seatsAvailable === 0) return 'sold-out';
  return null;
}

export const blockerLabels: Record<BookingBlocker, string> = {
  'sold-out': 'Sold out',
  started: 'Already started',
};
