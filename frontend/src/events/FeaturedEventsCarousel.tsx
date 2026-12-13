import { useQuery } from '@tanstack/react-query';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import type { TicketedEvent } from '../api/types';
import { errorMessage } from '../lib/errors';
import { formatCategory, formatPrice, formatSeatsLeft, toStubDate } from '../lib/format';
import { useReducedMotion } from '../lib/useReducedMotion';
import { Button } from '../ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../ui/QueryStates';
import { fetchEvents } from './api';
import { BookButton } from './BookButton';
import { categoryArtClasses } from './EventCard';
import { eventImage } from './eventImages';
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
    // A fresh timeout per slide keeps the timer in step with the countdown bar after manual moves.
    const timer = window.setTimeout(() => setActiveIndex((index) => (index + 1) % events.length), rotationMs);
    return () => window.clearTimeout(timer);
  }, [activeIndex, events.length, isPaused, rotationMs]);

  function pauseOnFocusLeave(relatedTarget: EventTarget | null) {
    if (!regionRef.current?.contains(relatedTarget as Node | null)) setIsInteractionPaused(false);
  }

  return (
    <section
      ref={regionRef}
      aria-label="Featured events"
      aria-roledescription="carousel"
      className="overflow-hidden rounded-xl bg-night text-white shadow-ticket"
      onMouseEnter={() => setIsInteractionPaused(true)}
      onMouseLeave={() => setIsInteractionPaused(false)}
      onFocusCapture={() => setIsInteractionPaused(true)}
      onBlurCapture={(event) => pauseOnFocusLeave(event.relatedTarget)}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-white/60">NOW SHOWING</p>
          <h2 className="text-xl font-bold">Featured this week</h2>
        </div>
        <Button variant="quiet" className="text-white" onClick={() => setIsUserPaused((paused) => !paused)}>
          {isUserPaused ? 'Play carousel' : 'Pause carousel'}
        </Button>
      </header>

      <div aria-live={isPaused ? 'polite' : 'off'} className="grid min-h-72 gap-5 p-5 md:grid-cols-[2fr_3fr]">
        <FeaturedArtwork key={`art-${activeEvent.id}`} event={activeEvent} />
        <FeaturedDetails key={`details-${activeEvent.id}`} event={activeEvent} onBook={() => onBook(activeEvent)} />
      </div>

      {events.length > 1 && (
        <footer className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4">
          <Button
            aria-label="Previous featured event"
            className="border-white/30 bg-white/10 text-white hover:border-white"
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
                className="flex h-11 w-9 items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 ${
                    index === activeIndex ? 'w-8 bg-white/30' : 'w-2 bg-white/40 hover:bg-white/70'
                  }`}
                >
                  {index === activeIndex && (
                    <span
                      key={`${activeIndex}-${isPaused}`}
                      className={`absolute inset-0 rounded-full bg-white ${isPaused ? '' : 'countdown'}`}
                      style={{ '--countdown-ms': `${rotationMs}ms` } as CSSProperties}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
          <Button
            aria-label="Next featured event"
            className="border-white/30 bg-white/10 text-white hover:border-white"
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
    <div
      className={`relative flex min-h-56 flex-col justify-between overflow-hidden rounded-lg bg-linear-to-br p-5 ${categoryArtClasses[event.category]}`}
    >
      <img src={eventImage(event)} alt="" className="ken-burns absolute inset-0 h-full w-full object-cover" />
      <span aria-hidden="true" className="fade-in absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-black/20" />
      <span className="relative self-start rounded bg-black/50 px-2 py-0.5 text-sm font-semibold">{category}</span>
      <time dateTime={event.startsAt} className="relative mt-auto">
        <span className="block text-5xl leading-none font-bold">{stub.day}</span>
        <span className="text-lg font-semibold">
          {stub.month}, {stub.time}
        </span>
      </time>
    </div>
  );
}

function FeaturedDetails({ event, onBook }: { event: TicketedEvent; onBook: () => void }) {
  return (
    <div role="group" aria-label={event.name} className="slide-in flex min-w-0 flex-col justify-between gap-6 py-2">
      <div>
        <p className="text-sm font-semibold text-white/60">{event.code}</p>
        <h3 className="mt-1 text-3xl leading-tight font-bold sm:text-5xl">{event.name}</h3>
        <p className="mt-3 text-lg text-white/75">{event.venue}</p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p>
          <span className="text-2xl font-bold">{formatPrice(event.priceInCents)}</span>
          <span className="ml-3 text-white/75">{formatSeatsLeft(event.seatsAvailable)}</span>
        </p>
        <BookButton event={event} onBook={onBook} />
      </div>
    </div>
  );
}
