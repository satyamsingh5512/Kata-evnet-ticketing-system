import { useId } from 'react';
import type { BookingWithEvent } from '../api/types';
import { TicketStub } from '../events/EventCard';
import { formatDateTime, formatPrice, toStubDate } from '../lib/format';
import { Button } from '../ui/Button';

interface BookingTicketProps {
  booking: BookingWithEvent;
  canCancel: boolean;
  onCancel: () => void;
}

export function BookingTicket({ booking, canCancel, onCancel }: BookingTicketProps) {
  const headingId = useId();
  const { event } = booking;
  const stub = toStubDate(event.startsAt);
  const isCancelled = booking.status === 'CANCELLED';

  return (
    <article
      aria-labelledby={headingId}
      className={`flex rounded-xl bg-card shadow-ticket ${isCancelled ? 'text-ink-muted opacity-75' : ''}`}
    >
      <TicketStub>
        <time dateTime={event.startsAt} className="flex flex-col items-center leading-none">
          <span className="text-sm font-semibold">{stub.month}</span>
          <span className="text-4xl font-bold">{stub.day}</span>
          <span className="mt-1 text-sm">{stub.time}</span>
        </time>
      </TicketStub>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 id={headingId} className={`text-xl leading-tight font-bold break-words ${isCancelled ? 'line-through' : ''}`}>
            {event.name}
          </h2>
          <p>{event.venue}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
            <span>{booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`}</span>
            <span className="font-semibold">{formatPrice(booking.totalInCents)}</span>
            <span>Booked {formatDateTime(booking.bookedAt)}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusStamp isCancelled={isCancelled} />
          {canCancel && <Button onClick={onCancel}>Cancel booking</Button>}
        </div>
      </div>
    </article>
  );
}

function StatusStamp({ isCancelled }: { isCancelled: boolean }) {
  return (
    <span
      className={`rounded border px-2 text-sm font-semibold ${
        isCancelled ? 'border-ink-muted text-ink-muted' : 'border-ok text-ok'
      }`}
    >
      {isCancelled ? 'Cancelled' : 'Confirmed'}
    </span>
  );
}
