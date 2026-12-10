import { type ReactNode, useId } from 'react';
import type { TicketedEvent } from '../api/types';
import { formatCategory, formatPrice, formatSeatsLeft, toStubDate } from '../lib/format';

interface EventCardProps {
  event: TicketedEvent;
  actions?: ReactNode;
}

export function EventCard({ event, actions }: EventCardProps) {
  const headingId = useId();
  const stub = toStubDate(event.startsAt);

  return (
    <article aria-labelledby={headingId} className="flex rounded-md border-2 border-ink bg-card shadow-ticket">
      <TicketStub>
        <time dateTime={event.startsAt} className="flex flex-col items-center leading-none">
          <span className="font-display text-lg font-semibold uppercase">{stub.month}</span>
          <span className="font-display text-5xl font-bold">{stub.day}</span>
          <span className="mt-1 text-sm text-ink-muted">
            {stub.weekday}, {stub.time}
          </span>
        </time>
      </TicketStub>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-ink-muted">{formatCategory(event.category)}</p>
          <h2 id={headingId} className="font-display text-3xl font-bold uppercase leading-tight break-words">
            {event.name}
          </h2>
          <p className="text-ink-muted">{event.venue}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
          <p>
            <span className="font-display text-2xl font-bold">{formatPrice(event.priceInCents)}</span>
            <span className="ml-3 text-sm font-semibold">{formatSeatsLeft(event.seatsAvailable)}</span>
          </p>
          {actions}
        </div>
      </div>
    </article>
  );
}

// The date stub on the left, split off by a dashed perforation with a notch at each end.
export function TicketStub({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex w-24 shrink-0 items-center justify-center border-r-2 border-dashed border-line px-2 py-4 sm:w-28">
      <span aria-hidden="true" className="absolute -top-0.5 -right-2.5 h-3 w-5 rounded-b-full border-2 border-t-0 border-ink bg-paper" />
      <span aria-hidden="true" className="absolute -bottom-0.5 -right-2.5 h-3 w-5 rounded-t-full border-2 border-b-0 border-ink bg-paper" />
      {children}
    </div>
  );
}
