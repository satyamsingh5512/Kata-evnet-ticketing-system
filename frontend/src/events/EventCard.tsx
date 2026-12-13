import { type ReactNode, useId } from 'react';
import type { EventCategory, TicketedEvent } from '../api/types';
import { formatCategory, formatPrice, formatSeatsLeft, toStubDate } from '../lib/format';
import { eventImage } from './eventImages';

// Shown under the photo while it loads, and instead of it if it fails.
export const categoryArtClasses: Record<EventCategory, string> = {
  CONCERT: 'from-fuchsia-800 via-rose-600 to-orange-400',
  CONFERENCE: 'from-slate-900 via-sky-800 to-cyan-500',
  SPORTS: 'from-emerald-900 via-emerald-700 to-lime-500',
  THEATRE: 'from-stone-900 via-red-900 to-amber-600',
};

interface EventCardProps {
  event: TicketedEvent;
  actions?: ReactNode;
}

export function EventCard({ event, actions }: EventCardProps) {
  const headingId = useId();
  const stub = toStubDate(event.startsAt);

  return (
    <article aria-labelledby={headingId} className="group flex h-full flex-col gap-2">
      <div className="overflow-hidden rounded-xl shadow-ticket transition duration-300 ease-out group-hover:-translate-y-1 group-hover:shadow-xl">
        <div className={`relative flex aspect-[4/5] flex-col justify-between overflow-hidden bg-linear-to-br p-3 text-white ${categoryArtClasses[event.category]}`}>
          <img
            src={eventImage(event)}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-black/10" />
          <span className="relative self-start rounded bg-black/50 px-2 py-0.5 text-xs font-semibold">
            {formatCategory(event.category)}
          </span>
          <p aria-hidden="true" className="relative line-clamp-3 text-2xl leading-tight font-bold break-words drop-shadow">
            {event.name}
          </p>
        </div>
        <time dateTime={event.startsAt} className="block bg-black px-3 py-1.5 text-sm text-white">
          {stub.weekday}, {stub.day} {stub.month} · {stub.time}
        </time>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 px-0.5">
        <h2 id={headingId} className="text-lg leading-snug font-semibold break-words">
          {event.name}
        </h2>
        <p className="text-sm text-ink-muted">{event.venue}</p>
        <p className="text-sm">
          <span className="font-semibold">{formatPrice(event.priceInCents)}</span>
          <span className="ml-2 text-ink-muted">{formatSeatsLeft(event.seatsAvailable)}</span>
        </p>
        {actions && <div className="mt-auto pt-2">{actions}</div>}
      </div>
    </article>
  );
}

// The date stub on the left of a ticket, split off by a dashed perforation with a notch at each end.
export function TicketStub({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex w-24 shrink-0 items-center justify-center border-r-2 border-dashed border-line px-2 py-4 sm:w-28">
      <span aria-hidden="true" className="absolute -top-px -right-2.5 h-3 w-5 rounded-b-full border border-t-0 border-line bg-paper" />
      <span aria-hidden="true" className="absolute -bottom-px -right-2.5 h-3 w-5 rounded-t-full border border-b-0 border-line bg-paper" />
      {children}
    </div>
  );
}
