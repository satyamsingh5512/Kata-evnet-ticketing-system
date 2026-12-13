import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import type { TicketedEvent } from '../api/types';
import { fetchEvents } from '../events/api';
import { BookButton } from '../events/BookButton';
import { BookingDialog } from '../events/BookingDialog';
import { EventCard } from '../events/EventCard';
import { emptyFilters } from '../events/filters';
import { errorMessage } from '../lib/errors';
import { useReducedMotion } from '../lib/useReducedMotion';
import { Alert } from '../ui/Alert';
import { EmptyState, ErrorState, LoadingState } from '../ui/QueryStates';

const RECOMMENDED_COUNT = 10;

// The one row on the home page backed by the real API: upcoming events you can book right here.
export function RecommendedEvents() {
  const rowRef = useRef<HTMLUListElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [eventToBook, setEventToBook] = useState<TicketedEvent | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['events', 'recommended', RECOMMENDED_COUNT],
    queryFn: () => fetchEvents(emptyFilters, 1, RECOMMENDED_COUNT),
  });

  function scrollRow(direction: 1 | -1) {
    const row = rowRef.current;
    if (!row) return;
    // Most of a screen at a time, with a floor so narrow or unmeasured rows still move.
    const distance = Math.max(row.clientWidth * 0.8, 240);
    row.scrollBy({ left: direction * distance, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  function openBooking(event: TicketedEvent) {
    setConfirmation(null);
    setEventToBook(event);
  }

  return (
    <section aria-labelledby="recommended-heading" className="reveal">
      <div className="mb-3 flex items-center justify-between gap-4">
        <div>
          <h2 id="recommended-heading" className="text-xl font-bold sm:text-2xl">
            Recommended events
          </h2>
          <p className="text-sm text-ink-muted">Live from the box office. Book seats right here.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/events" viewTransition className="mr-2 text-sm font-medium text-accent hover:underline">
            See all
          </Link>
          <RowArrow direction={-1} onClick={() => scrollRow(-1)} />
          <RowArrow direction={1} onClick={() => scrollRow(1)} />
        </div>
      </div>
      {confirmation && (
        <div className="mb-3">
          <Alert tone="success">{confirmation}</Alert>
        </div>
      )}
      <Row query={query} rowRef={rowRef} onBook={openBooking} />
      {eventToBook && (
        <BookingDialog
          event={eventToBook}
          onClose={() => setEventToBook(null)}
          onBooked={(message) => {
            setEventToBook(null);
            setConfirmation(message);
          }}
        />
      )}
    </section>
  );
}

function RowArrow({ direction, onClick }: { direction: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Scroll recommended events ${direction === 1 ? 'right' : 'left'}`}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-ink shadow-ticket transition hover:scale-110 hover:shadow-md active:scale-95"
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d={direction === 1 ? 'm7 4 6 6-6 6' : 'm13 4-6 6 6 6'} />
      </svg>
    </button>
  );
}

interface RowProps {
  query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof fetchEvents>>>>;
  rowRef: React.RefObject<HTMLUListElement | null>;
  onBook: (event: TicketedEvent) => void;
}

function Row({ query, rowRef, onBook }: RowProps) {
  if (query.isPending) return <LoadingState label="Loading recommended events" />;
  if (query.isError) {
    return (
      <ErrorState message={`Could not load recommended events. ${errorMessage(query.error)}`} onRetry={() => query.refetch()} />
    );
  }
  if (query.data.items.length === 0) return <EmptyState>No upcoming events yet.</EmptyState>;

  return (
    <ul ref={rowRef} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:px-0">
      {query.data.items.map((event, index) => (
        <li
          key={event.id}
          className="slide-in w-[42%] shrink-0 snap-start sm:w-[30%] md:w-[23%] lg:w-[18.6%] xl:w-[15.8%]"
          style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
        >
          <EventCard event={event} actions={<BookButton event={event} onBook={() => onBook(event)} />} />
        </li>
      ))}
    </ul>
  );
}
