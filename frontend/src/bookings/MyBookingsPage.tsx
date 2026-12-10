import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import type { BookingWithEvent } from '../api/types';
import { getBookingBlocker } from '../events/bookability';
import { errorMessage } from '../lib/errors';
import { formatDateTime } from '../lib/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { EmptyState, ErrorState, LoadingState } from '../ui/QueryStates';
import { cancelBooking, fetchMyBookings } from './api';
import { BookingTicket } from './BookingTicket';

function isCancellable(booking: BookingWithEvent, now: Date): boolean {
  return booking.status === 'CONFIRMED' && getBookingBlocker(booking.event, now) !== 'started';
}

export function MyBookingsPage() {
  const bookingsQuery = useQuery({ queryKey: ['my-bookings'], queryFn: fetchMyBookings });
  const [bookingToCancel, setBookingToCancel] = useState<BookingWithEvent | null>(null);
  const now = new Date();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-5xl font-bold uppercase">My bookings</h1>
      {bookingsQuery.isPending && <LoadingState label="Loading your bookings" />}
      {bookingsQuery.isError && (
        <ErrorState
          message={`Could not load your bookings. ${errorMessage(bookingsQuery.error)}`}
          onRetry={() => bookingsQuery.refetch()}
        />
      )}
      {bookingsQuery.data?.length === 0 && (
        <EmptyState>
          <p>You have no bookings yet.</p>
          <Link to="/" className="mt-3 inline-block font-semibold text-ink underline underline-offset-4">
            Browse events
          </Link>
        </EmptyState>
      )}
      {bookingsQuery.data && bookingsQuery.data.length > 0 && (
        <ul className="flex flex-col gap-4">
          {bookingsQuery.data.map((booking) => (
            <li key={booking.id}>
              <BookingTicket
                booking={booking}
                canCancel={isCancellable(booking, now)}
                onCancel={() => setBookingToCancel(booking)}
              />
            </li>
          ))}
        </ul>
      )}
      {bookingToCancel && (
        <CancelBookingDialog booking={bookingToCancel} onClose={() => setBookingToCancel(null)} />
      )}
    </div>
  );
}

function CancelBookingDialog({ booking, onClose }: { booking: BookingWithEvent; onClose: () => void }) {
  const queryClient = useQueryClient();
  const cancellation = useMutation({
    mutationFn: () => cancelBooking(booking.id),
    onSuccess: async () => {
      // Seats go back to the event, so the events list is stale too.
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      onClose();
    },
  });

  return (
    <Dialog title="Cancel this booking?" onClose={onClose}>
      <p>
        {booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`} for <strong>{booking.event.name}</strong> on{' '}
        {formatDateTime(booking.event.startsAt)}. The seats go back on sale.
      </p>
      {cancellation.isError && (
        <div className="mt-4">
          <Alert>{errorMessage(cancellation.error)}</Alert>
        </div>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button onClick={onClose}>Keep booking</Button>
        <Button variant="primary" disabled={cancellation.isPending} onClick={() => cancellation.mutate()}>
          {cancellation.isPending ? 'Cancelling' : 'Yes, cancel it'}
        </Button>
      </div>
    </Dialog>
  );
}
