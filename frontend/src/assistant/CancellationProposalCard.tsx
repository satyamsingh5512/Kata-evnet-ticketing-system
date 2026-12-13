import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelBooking } from '../bookings/api';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import type { CancellationProposal } from './api';

interface CancellationProposalCardProps {
  proposal: CancellationProposal;
  onDismiss: () => void;
  onCancelled: (message: string) => void;
}

export function CancellationProposalCard({ proposal, onDismiss, onCancelled }: CancellationProposalCardProps) {
  const queryClient = useQueryClient();
  const { booking } = proposal;
  const ticketLabel = booking.tickets === 1 ? '1 ticket' : `${booking.tickets} tickets`;
  const cancellation = useMutation({
    // The API re-checks ownership, status and start time in one conditional update.
    mutationFn: () => cancelBooking(booking.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['my-bookings'] }),
      ]);
      onCancelled(`Cancelled ${ticketLabel} for ${booking.event.name}. The seats are released.`);
    },
  });

  return (
    <section aria-label="Cancellation proposal" className="slide-in rounded-xl border border-stamp/30 bg-card p-4 shadow-ticket">
      <p className="text-xs font-semibold tracking-wider text-stamp">NOTHING CANCELLED YET</p>
      <h3 className="mt-1 text-lg leading-tight font-bold">{booking.event.name}</h3>
      <p className="text-sm text-ink-muted">
        {booking.event.venue}, {formatDateTime(booking.event.startsAt)}
      </p>
      <p className="mt-2 text-sm">
        {ticketLabel} · <span className="font-semibold">{formatPrice(booking.totalInCents)}</span>
      </p>
      {cancellation.isError && (
        <div className="mt-3">
          <Alert>{errorMessage(cancellation.error)}</Alert>
        </div>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button onClick={onDismiss}>Keep booking</Button>
        <Button variant="primary" disabled={cancellation.isPending} onClick={() => cancellation.mutate()}>
          {cancellation.isPending ? 'Cancelling' : 'Confirm cancellation'}
        </Button>
      </div>
    </section>
  );
}
