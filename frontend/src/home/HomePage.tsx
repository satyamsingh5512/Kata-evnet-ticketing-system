import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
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
        <img src={categoryImage('CONCERT', 2)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-r from-night via-night/85 to-night/20" />
        <div className="relative max-w-xl">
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
  const recommendedQuery = useQuery({
    queryKey: ['events', 'recommended', RECOMMENDED_COUNT],
    queryFn: () => fetchEvents(emptyFilters, 1, RECOMMENDED_COUNT),
  });

  return (
    <section aria-labelledby="recommended-heading">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 id="recommended-heading" className="text-2xl font-bold">
          Recommended events
        </h2>
        <Link to="/events" className="text-sm font-semibold text-stamp hover:underline">
          See all
        </Link>
      </div>
      <RecommendedRow query={recommendedQuery} onBook={onBook} />
    </section>
  );
}

interface RecommendedRowProps {
  query: ReturnType<typeof useQuery<Awaited<ReturnType<typeof fetchEvents>>>>;
  onBook: (event: TicketedEvent) => void;
}

function RecommendedRow({ query, onBook }: RecommendedRowProps) {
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
    <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
      {query.data.items.map((event) => (
        <li key={event.id} className="w-44 shrink-0 snap-start sm:w-52">
          <EventCard event={event} actions={<BookButton event={event} onBook={() => onBook(event)} />} />
        </li>
      ))}
    </ul>
  );
}

function CategoryTiles() {
  return (
    <section aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="mb-4 text-2xl font-bold">
        Browse by category
      </h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {categoryLinks.map((link) => (
          <li key={link.category}>
            <Link
              to={link.href}
              className={`relative flex aspect-[4/3] items-end overflow-hidden rounded-xl bg-linear-to-br p-4 text-2xl font-bold text-white shadow-ticket transition-transform hover:-translate-y-1 ${categoryArtClasses[link.category]}`}
            >
              <img src={categoryImage(link.category)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent" />
              <span className="relative">{link.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
