import { useQuery } from '@tanstack/react-query';
import { type RefObject, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { TicketedEvent } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { fetchEvents } from '../events/api';
import { BookButton } from '../events/BookButton';
import { BookingDialog } from '../events/BookingDialog';
import { categoryLinks } from '../events/categoryLinks';
import { categoryArtClasses, EventCard } from '../events/EventCard';
import { FeaturedEventsCarousel } from '../events/FeaturedEventsCarousel';
import { categoryImage } from '../events/eventImages';
import { emptyFilters } from '../events/filters';
import { errorMessage } from '../lib/errors';
import { useReducedMotion } from '../lib/useReducedMotion';
import { Alert } from '../ui/Alert';
import { EmptyState, ErrorState, LoadingState } from '../ui/QueryStates';

const RECOMMENDED_COUNT = 10;

export function HomePage() {
  const { user } = useAuth();
  if (!user) return <VisitorHome />;
  return <MemberHome />;
}

function VisitorHome() {
  return (
    <div className="flex flex-col gap-10">
      <section className="relative overflow-hidden rounded-xl bg-night px-6 py-12 text-white shadow-ticket sm:px-10 sm:py-16">
        <img src={categoryImage('CONCERT', 2)} alt="" className="ken-burns absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-night via-night/85 to-night/20" />
        <div className="slide-in relative max-w-xl">
          <p className="text-xs font-semibold tracking-widest text-white/60">CONCERTS · CONFERENCES · SPORTS · THEATRE</p>
          <h1 className="mt-2 text-4xl leading-tight font-bold sm:text-5xl">Live events, booked in a minute</h1>
          <p className="mt-4 text-lg text-white/75">
            Pick a show, choose how many seats you want and get your tickets straight away.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex min-h-11 items-center rounded-lg bg-stamp px-5 font-semibold text-white hover:bg-stamp-dark"
            >
              Create an account
            </Link>
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center rounded-lg border border-white/40 px-5 font-semibold text-white hover:border-white"
            >
              Log in
            </Link>
          </div>
        </div>
      </section>
      <CategoryTiles />
    </div>
  );
}

function MemberHome() {
  const [eventToBook, setEventToBook] = useState<TicketedEvent | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  function openBooking(event: TicketedEvent) {
    setConfirmation(null);
    setEventToBook(event);
  }

  function handleBooked(message: string) {
    setEventToBook(null);
    setConfirmation(message);
  }

  return (
    <div className="flex flex-col gap-10">
      {confirmation && <Alert tone="success">{confirmation}</Alert>}
      <FeaturedEventsCarousel onBook={openBooking} />
      <RecommendedEvents onBook={openBooking} />
      <CategoryTiles />
      {eventToBook && (
        <BookingDialog event={eventToBook} onClose={() => setEventToBook(null)} onBooked={handleBooked} />
      )}
    </div>
  );
}

function RecommendedEvents({ onBook }: { onBook: (event: TicketedEvent) => void }) {
  const rowRef = useRef<HTMLUListElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const recommendedQuery = useQuery({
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

  return (
    <section aria-labelledby="recommended-heading" className="reveal">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="recommended-heading" className="text-2xl font-bold">
          Recommended events
        </h2>
        <div className="flex items-center gap-2">
          <Link to="/events" viewTransition className="mr-2 text-sm font-semibold text-stamp hover:underline">
            See all
          </Link>
          <RowArrow direction={-1} onClick={() => scrollRow(-1)} />
          <RowArrow direction={1} onClick={() => scrollRow(1)} />
        </div>
      </div>
      <RecommendedRow query={recommendedQuery} rowRef={rowRef} onBook={onBook} />
    </section>
  );
}

function RowArrow({ direction, onClick }: { direction: 1 | -1; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Scroll recommended events ${direction === 1 ? 'right' : 'left'}`}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-card text-ink shadow-ticket transition hover:scale-110 hover:shadow-md active:scale-95"
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d={direction === 1 ? 'm7 4 6 6-6 6' : 'm13 4-6 6 6 6'} />
      </svg>
    </button>
  );
}

interface RecommendedRowProps {
  query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof fetchEvents>>>>;
  rowRef: RefObject<HTMLUListElement | null>;
  onBook: (event: TicketedEvent) => void;
}

function RecommendedRow({ query, rowRef, onBook }: RecommendedRowProps) {
  if (query.isPending) return <LoadingState label="Loading recommended events" />;
  if (query.isError) {
    return (
      <ErrorState
        message={`Could not load recommended events. ${errorMessage(query.error)}`}
        onRetry={() => query.refetch()}
      />
    );
  }
  if (query.data.items.length === 0) return <EmptyState>No upcoming events yet.</EmptyState>;

  return (
    <ul ref={rowRef} className="edge-fade no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pt-2 pb-4">
      {query.data.items.map((event, index) => (
        <li
          key={event.id}
          className="slide-in w-44 shrink-0 snap-start sm:w-52"
          style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
        >
          <EventCard event={event} actions={<BookButton event={event} onBook={() => onBook(event)} />} />
        </li>
      ))}
    </ul>
  );
}

function CategoryTiles() {
  return (
    <section aria-labelledby="categories-heading" className="reveal">
      <h2 id="categories-heading" className="mb-4 text-2xl font-bold">
        Browse by category
      </h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {categoryLinks.map((link) => (
          <li key={link.category} className="reveal">
            <Link
              to={link.href}
              viewTransition
              className={`group relative flex aspect-[4/3] items-end overflow-hidden rounded-xl bg-linear-to-br p-4 text-2xl font-bold text-white shadow-ticket transition duration-300 hover:-translate-y-1 hover:shadow-xl ${categoryArtClasses[link.category]}`}
            >
              <img
                src={categoryImage(link.category)}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
              <span className="relative">{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
