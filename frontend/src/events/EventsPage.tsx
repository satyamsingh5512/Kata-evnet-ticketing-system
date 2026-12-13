import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Page, TicketedEvent } from '../api/types';
import { errorMessage } from '../lib/errors';
import { Alert } from '../ui/Alert';
import { Pagination } from '../ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../ui/QueryStates';
import { fetchEvents } from './api';
import { BookButton } from './BookButton';
import { BookingDialog } from './BookingDialog';
import { EventCard } from './EventCard';
import { EventFiltersForm } from './EventFiltersForm';
import { FeaturedEventsCarousel } from './FeaturedEventsCarousel';
import { type EventFilters, filtersFromUrl, hasActiveFilters } from './filters';

export function EventsPage() {
  const [searchParams] = useSearchParams();
  // Remount when the URL filters change, so a header link reached from this page resets the form.
  return <EventsList key={searchParams.toString()} initialFilters={filtersFromUrl(searchParams)} />;
}

function EventsList({ initialFilters }: { initialFilters: EventFilters }) {
  const [filters, setFilters] = useState<EventFilters>(initialFilters);
  const [page, setPage] = useState(1);
  const [eventToBook, setEventToBook] = useState<TicketedEvent | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const eventsQuery = useQuery({
    queryKey: ['events', filters, page],
    queryFn: () => fetchEvents(filters, page),
    placeholderData: keepPreviousData,
  });

  function search(nextFilters: EventFilters) {
    setFilters(nextFilters);
    setPage(1);
  }

  function handleBooked(message: string) {
    setEventToBook(null);
    setConfirmation(message);
  }

  return (
    <div className="flex flex-col gap-6">
      {confirmation && <Alert tone="success">{confirmation}</Alert>}
      <FeaturedEventsCarousel
        onBook={(event) => {
          setConfirmation(null);
          setEventToBook(event);
        }}
      />
      <h1 className="text-2xl font-bold">Upcoming events</h1>
      <EventFiltersForm initialFilters={initialFilters} onSearch={search} />
      <EventResults
        query={eventsQuery}
        isFiltered={hasActiveFilters(filters)}
        onPageChange={setPage}
        onBook={(event) => {
          setConfirmation(null);
          setEventToBook(event);
        }}
      />
      {eventToBook && (
        <BookingDialog event={eventToBook} onClose={() => setEventToBook(null)} onBooked={handleBooked} />
      )}
    </div>
  );
}

interface EventResultsProps {
  query: ReturnType<typeof useQuery<Page<TicketedEvent>>>;
  isFiltered: boolean;
  onPageChange: (page: number) => void;
  onBook: (event: TicketedEvent) => void;
}

function EventResults({ query, isFiltered, onPageChange, onBook }: EventResultsProps) {
  if (query.isPending) return <LoadingState label="Loading events" />;
  if (query.isError) {
    return (
      <ErrorState message={`Could not load events. ${errorMessage(query.error)}`} onRetry={() => query.refetch()} />
    );
  }

  const { items, total, isTotalCapped, page, pageSize } = query.data;
  if (items.length === 0) {
    return <EmptyState>{isFiltered ? 'No events match these filters.' : 'No upcoming events yet.'}</EmptyState>;
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((event) => (
          <li key={event.id} className="reveal">
            <EventCard event={event} actions={<BookButton event={event} onBook={() => onBook(event)} />} />
          </li>
        ))}
      </ul>
      <Pagination
        page={page}
        pageCount={Math.ceil(total / pageSize)}
        hasMorePages={isTotalCapped && items.length === pageSize}
        onChange={onPageChange}
      />
    </>
  );
}
