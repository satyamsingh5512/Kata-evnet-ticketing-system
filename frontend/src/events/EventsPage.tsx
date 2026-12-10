import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { Page, TicketedEvent } from '../api/types';
import { errorMessage } from '../lib/errors';
import { Button } from '../ui/Button';
import { EmptyState, ErrorState, LoadingState } from '../ui/QueryStates';
import { fetchEvents } from './api';
import { EventCard } from './EventCard';
import { EventFiltersForm } from './EventFiltersForm';
import { emptyFilters, type EventFilters, hasActiveFilters } from './filters';

export function EventsPage() {
  const [filters, setFilters] = useState<EventFilters>(emptyFilters);
  const [page, setPage] = useState(1);

  const eventsQuery = useQuery({
    queryKey: ['events', filters, page],
    queryFn: () => fetchEvents(filters, page),
    placeholderData: keepPreviousData,
  });

  function search(nextFilters: EventFilters) {
    setFilters(nextFilters);
    setPage(1);
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-5xl font-bold uppercase">Upcoming events</h1>
      <EventFiltersForm onSearch={search} />
      <EventResults
        query={eventsQuery}
        isFiltered={hasActiveFilters(filters)}
        onPageChange={setPage}
      />
    </div>
  );
}

interface EventResultsProps {
  query: ReturnType<typeof useQuery<Page<TicketedEvent>>>;
  isFiltered: boolean;
  onPageChange: (page: number) => void;
}

function EventResults({ query, isFiltered, onPageChange }: EventResultsProps) {
  if (query.isPending) return <LoadingState label="Loading events" />;
  if (query.isError) {
    return (
      <ErrorState message={`Could not load events. ${errorMessage(query.error)}`} onRetry={() => query.refetch()} />
    );
  }

  const { items, total, page, pageSize } = query.data;
  if (items.length === 0) {
    return <EmptyState>{isFiltered ? 'No events match these filters.' : 'No upcoming events yet.'}</EmptyState>;
  }

  return (
    <>
      <ul className="grid gap-5 lg:grid-cols-2">
        {items.map((event) => (
          <li key={event.id}>
            <EventCard event={event} />
          </li>
        ))}
      </ul>
      <Pagination page={page} pageCount={Math.ceil(total / pageSize)} onChange={onPageChange} />
    </>
  );
}

function Pagination({ page, pageCount, onChange }: { page: number; pageCount: number; onChange: (page: number) => void }) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4">
      <Button onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Previous page
      </Button>
      <span className="font-semibold">
        Page {page} of {pageCount}
      </span>
      <Button onClick={() => onChange(page + 1)} disabled={page >= pageCount}>
        Next page
      </Button>
    </nav>
  );
}
