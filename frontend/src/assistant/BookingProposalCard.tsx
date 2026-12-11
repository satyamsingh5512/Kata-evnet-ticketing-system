import { useMutation, useQueryClient } from '@tanstack/react-query';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice, formatSeatsLeft } from '../lib/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { TicketStub } from '../events/EventCard';
import { confirmAssistantBooking, type BookingProposal } from './api';

interface BookingProposalCardProps {
  proposal: BookingProposal;
  onCancel: () => void;
  onBooked: (message: string) => void;
}

export function BookingProposalCard({ proposal, onCancel, onBooked }: BookingProposalCardProps) {
  const queryClient = useQueryClient();
  const { event, tickets, totalInCents } = proposal;
  const confirmation = useMutation({
    mutationFn: () => confirmAssistantBooking(proposal),
    onSuccess: async (booking) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['my-bookings'] }),
      ]);
      onBooked(`Booked ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}.`);
    },
  });

  return (
    <section aria-label="Booking proposal" className="flex overflow-hidden rounded-md border-2 border-ink bg-card shadow-ticket">
      <TicketStub>
        <span className="font-display text-center text-lg font-bold uppercase leading-tight">Review<br />first</span>
      </TicketStub>
      <div className="min-w-0 flex-1 p-4 sm:p-5">
        <p className="text-sm font-semibold uppercase tracking-wider text-stamp">No seats held yet</p>
        <h3 className="font-display text-3xl font-bold uppercase">{event.name}</h3>
        <p className="text-ink-muted">{event.venue}, {formatDateTime(event.startsAt)}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-y-2 border-dashed border-line py-3 sm:grid-cols-3">
          <div><dt className="text-sm text-ink-muted">Tickets</dt><dd className="font-semibold">{tickets}</dd></div>
          <div><dt className="text-sm text-ink-muted">Total now</dt><dd className="font-display text-2xl font-bold">{formatPrice(totalInCents)}</dd></div>
          <div><dt className="text-sm text-ink-muted">Availability</dt><dd className="font-semibold">{formatSeatsLeft(event.seatsAvailable)}</dd></div>
        </dl>
        {confirmation.isError && <div className="mt-4"><Alert>{errorMessage(confirmation.error)}</Alert></div>}
        <p className="mt-3 text-sm text-ink-muted">Price and seats are checked again when you confirm.</p>
        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button onClick={onCancel}>Cancel proposal</Button>
          <Button variant="primary" disabled={confirmation.isPending} onClick={() => confirmation.mutate()}>
            {confirmation.isPending ? 'Booking' : 'Confirm booking'}
          </Button>
        </div>
      </div>
    </section>
  );
}
