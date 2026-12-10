import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { TicketedEvent } from '../api/types';
import { fetchEvents } from '../events/api';
import { emptyFilters } from '../events/filters';
import { errorMessage } from '../lib/errors';
import { formatCategory, formatDateTime, formatPrice } from '../lib/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Pagination } from '../ui/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../ui/QueryStates';
import { AddSeatsDialog } from './AddSeatsDialog';
import { DeleteEventDialog } from './DeleteEventDialog';
import { EventFormDialog } from './EventFormDialog';

type OpenDialog =
  | { kind: 'create' }
  | { kind: 'edit' | 'add-seats' | 'delete'; event: TicketedEvent }
  | null;

export function ManageEventsPage() {
  const [page, setPage] = useState(1);
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const eventsQuery = useQuery({
    queryKey: ['events', emptyFilters, page],
    queryFn: () => fetchEvents(emptyFilters, page),
    placeholderData: keepPreviousData,
  });

  function finish(message: string) {
    setOpenDialog(null);
    setNotice(message);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl font-bold uppercase">Manage events</h1>
        <Button variant="primary" onClick={() => setOpenDialog({ kind: 'create' })}>
          New event
        </Button>
      </div>
      <p className="text-ink-muted">Upcoming events only. Seats change through bookings and Add seats.</p>
      {notice && <Alert tone="success">{notice}</Alert>}

      {eventsQuery.isPending && <LoadingState label="Loading events" />}
      {eventsQuery.isError && (
        <ErrorState message={`Could not load events. ${errorMessage(eventsQuery.error)}`} onRetry={() => eventsQuery.refetch()} />
      )}
      {eventsQuery.data?.items.length === 0 && <EmptyState>No upcoming events. Create the first one.</EmptyState>}
      {eventsQuery.data && eventsQuery.data.items.length > 0 && (
        <>
          <EventsTable
            events={eventsQuery.data.items}
            onEdit={(event) => setOpenDialog({ kind: 'edit', event })}
            onAddSeats={(event) => setOpenDialog({ kind: 'add-seats', event })}
            onDelete={(event) => setOpenDialog({ kind: 'delete', event })}
          />
          <Pagination
            page={eventsQuery.data.page}
            pageCount={Math.ceil(eventsQuery.data.total / eventsQuery.data.pageSize)}
            hasMorePages={eventsQuery.data.isTotalCapped && eventsQuery.data.items.length === eventsQuery.data.pageSize}
            onChange={setPage}
          />
        </>
      )}

      {openDialog?.kind === 'create' && <EventFormDialog onClose={() => setOpenDialog(null)} onSaved={finish} />}
      {openDialog?.kind === 'edit' && (
        <EventFormDialog event={openDialog.event} onClose={() => setOpenDialog(null)} onSaved={finish} />
      )}
      {openDialog?.kind === 'add-seats' && (
        <AddSeatsDialog event={openDialog.event} onClose={() => setOpenDialog(null)} onSaved={finish} />
      )}
      {openDialog?.kind === 'delete' && (
        <DeleteEventDialog event={openDialog.event} onClose={() => setOpenDialog(null)} onDeleted={finish} />
      )}
    </div>
  );
}

interface EventsTableProps {
  events: TicketedEvent[];
  onEdit: (event: TicketedEvent) => void;
  onAddSeats: (event: TicketedEvent) => void;
  onDelete: (event: TicketedEvent) => void;
}

function EventsTable({ events, onEdit, onAddSeats, onDelete }: EventsTableProps) {
  return (
    // Scrolls inside its own box on narrow screens so the page itself never scrolls sideways.
    <div className="overflow-x-auto rounded-md border-2 border-ink bg-card">
      <table className="w-full min-w-[44rem] text-left">
        <thead className="border-b-2 border-ink font-display text-lg uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">Event</th>
            <th scope="col" className="px-4 py-3">Code</th>
            <th scope="col" className="px-4 py-3">Starts</th>
            <th scope="col" className="px-4 py-3 text-right">Price</th>
            <th scope="col" className="px-4 py-3 text-right">Seats</th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="border-b border-line last:border-b-0">
              <th scope="row" className="px-4 py-3 font-semibold">
                {event.name}
                <span className="block text-sm font-normal text-ink-muted">
                  {formatCategory(event.category)}, {event.venue}
                </span>
              </th>
              <td className="px-4 py-3 font-display text-lg">{event.code}</td>
              <td className="px-4 py-3">{formatDateTime(event.startsAt)}</td>
              <td className="px-4 py-3 text-right">{formatPrice(event.priceInCents)}</td>
              <td className="px-4 py-3 text-right font-semibold">{event.seatsAvailable}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  <Button onClick={() => onEdit(event)}>Edit</Button>
                  <Button onClick={() => onAddSeats(event)}>Add seats</Button>
                  <Button onClick={() => onDelete(event)}>Delete</Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
