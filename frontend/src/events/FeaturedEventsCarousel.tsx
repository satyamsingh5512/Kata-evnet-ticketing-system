import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import type { TicketedEvent } from '../api/types';
import { errorMessage } from '../lib/errors';
import { formatCategory, formatPrice, formatSeatsLeft, toStubDate } from '../lib/format';
import { useReducedMotion } from '../lib/useReducedMotion';
import { Button } from '../ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../ui/QueryStates';
import { fetchEvents } from './api';
import { BookButton } from './BookButton';
import { emptyFilters } from './filters';

const ROTATION_MS = 6_000;
const FEATURED_COUNT = 5;

interface FeaturedEventsCarouselProps {
  onBook: (event: TicketedEvent) => void;
  rotationMs?: number;
}

export function FeaturedEventsCarousel({ onBook, rotationMs = ROTATION_MS }: FeaturedEventsCarouselProps) {
  const featuredQuery = useQuery({
    queryKey: ['events', 'featured', FEATURED_COUNT],
    queryFn: () => fetchEvents(emptyFilters, 1, FEATURED_COUNT),
  });

  if (featuredQuery.isPending) return <LoadingState label="Loading featured events" />;
  if (featuredQuery.isError) {
    return (
      <ErrorState
        message={`Could not load featured events. ${errorMessage(featuredQuery.error)}`}
        onRetry={() => featuredQuery.refetch()}
      />
    );
  }
  if (featuredQuery.data.items.length === 0) return <EmptyState>No featured events right now.</EmptyState>;

  return <FeaturedSlides events={featuredQuery.data.items} onBook={onBook} rotationMs={rotationMs} />;
}

function FeaturedSlides({
  events,
  onBook,
  rotationMs,
}: {
  events: TicketedEvent[];
  onBook: (event: TicketedEvent) => void;
  rotationMs: number;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isUserPaused, setIsUserPaused] = useState(prefersReducedMotion);
  const [isInteractionPaused, setIsInteractionPaused] = useState(false);
  const regionRef = useRef<HTMLElement>(null);
  const isPaused = isUserPaused || isInteractionPaused || events.length < 2;
  const activeEvent = events[activeIndex % events.length];

  useEffect(() => {
    if (prefersReducedMotion) setIsUserPaused(true);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => setActiveIndex((index) => (index + 1) % events.length), rotationMs);
    return () => window.clearInterval(timer);
  }, [events.length, isPaused, rotationMs]);

  function pauseOnFocusLeave(relatedTarget: EventTarget | null) {
    if (!regionRef.current?.contains(relatedTarget as Node | null)) setIsInteractionPaused(false);
  }

  return (
    <section
      ref={regionRef}
      aria-label="Featured events"
      aria-roledescription="carousel"
      className="overflow-hidden rounded-md border-2 border-ink bg-card shadow-ticket"
      onMouseEnter={() => setIsInteractionPaused(true)}
      onMouseLeave={() => setIsInteractionPaused(false)}
      onFocusCapture={() => setIsInteractionPaused(true)}
      onBlurCapture={(event) => pauseOnFocusLeave(event.relatedTarget)}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink px-4 py-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-stamp">Now showing</p>
          <h2 className="font-display text-3xl font-bold uppercase">Featured this week</h2>
        </div>
        <Button variant="quiet" onClick={() => setIsUserPaused((paused) => !paused)}>
          {isUserPaused ? 'Play carousel' : 'Pause carousel'}
        </Button>
      </header>

      <div aria-live={isPaused ? 'polite' : 'off'} className="grid min-h-72 md:grid-cols-[2fr_3fr]">
        <FeaturedArtwork event={activeEvent} />
        <FeaturedDetails event={activeEvent} onBook={() => onBook(activeEvent)} />
      </div>

      {events.length > 1 && (
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink px-4 py-3">
          <Button
            aria-label="Previous featured event"
            onClick={() => setActiveIndex((activeIndex - 1 + events.length) % events.length)}
          >
            Previous
          </Button>
          <div className="flex items-center" aria-label="Choose featured event">
            {events.map((event, index) => (
              <button
                key={event.id}
                type="button"
                aria-label={`Show ${event.name}`}
                aria-current={index === activeIndex ? 'true' : undefined}
                onClick={() => setActiveIndex(index)}
                className="flex h-11 w-11 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={`h-3 w-3 rounded-full border-2 border-ink ${index === activeIndex ? 'bg-stamp' : 'bg-card'}`}
                />
              </button>
            ))}
          </div>
          <Button
            aria-label="Next featured event"
            onClick={() => setActiveIndex((activeIndex + 1) % events.length)}
          >
            Next
          </Button>
        </footer>
      )}
    </section>
  );
}

function FeaturedArtwork({ event }: { event: TicketedEvent }) {
  const category = formatCategory(event.category);
  const stub = toStubDate(event.startsAt);

  return (
    <div className="relative flex min-h-56 flex-col justify-between overflow-hidden bg-ink p-6 text-paper">
      <p className="font-display text-lg font-semibold uppercase tracking-[0.2em]">{category}</p>
      <p aria-hidden="true" className="absolute -right-2 top-8 max-w-[80%] text-right font-display text-7xl font-bold uppercase leading-[0.8] text-paper/10 sm:text-8xl">
        {category}
      </p>
      <time dateTime={event.startsAt} className="relative mt-auto font-display uppercase">
        <span className="block text-6xl font-bold leading-none">{stub.day}</span>
        <span className="text-xl font-semibold">{stub.month}, {stub.time}</span>
      </time>
      <span aria-hidden="true" className="absolute -right-3 top-0 h-full border-r-4 border-dashed border-paper/40" />
    </div>
  );
}

function FeaturedDetails({ event, onBook }: { event: TicketedEvent; onBook: () => void }) {
  return (
    <div role="group" aria-label={event.name} className="flex min-w-0 flex-col justify-between gap-6 p-6 sm:p-8">
      <div>
        <p className="font-display text-lg font-semibold uppercase tracking-wide text-stamp">{event.code}</p>
        <h3 className="mt-1 font-display text-4xl font-bold uppercase leading-none sm:text-6xl">{event.name}</h3>
        <p className="mt-3 text-lg text-ink-muted">{event.venue}</p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p>
          <span className="font-display text-3xl font-bold">{formatPrice(event.priceInCents)}</span>
          <span className="ml-3 font-semibold">{formatSeatsLeft(event.seatsAvailable)}</span>
        </p>
        <BookButton event={event} onBook={onBook} />
      </div>
    </div>
  );
}
