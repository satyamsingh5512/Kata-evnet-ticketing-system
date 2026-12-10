import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import type { TicketedEvent } from '../api/types';
import { errorMessage } from '../lib/errors';
import { formatDateTime, formatPrice } from '../lib/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextField } from '../ui/TextField';
import { bookTickets } from './api';

interface BookingDialogProps {
  event: TicketedEvent;
  onClose: () => void;
  onBooked: (message: string) => void;
}

export function BookingDialog({ event, onClose, onBooked }: BookingDialogProps) {
  const queryClient = useQueryClient();
  const [ticketsInput, setTicketsInput] = useState('1');
  const [ticketsError, setTicketsError] = useState<string>();
  const tickets = Number(ticketsInput);

  const booking = useMutation({
    mutationFn: () => bookTickets(event.id, tickets),
    onSuccess: async (booked) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      onBooked(`Booked ${booked.tickets} ${booked.tickets === 1 ? 'ticket' : 'tickets'} for ${event.name}.`);
    },
  });

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    const error = validateTickets(tickets, event.seatsAvailable);
    setTicketsError(error);
    if (!error) booking.mutate();
  }

  return (
    <Dialog title={`Book ${event.name}`} onClose={onClose}>
      <p className="text-ink-muted">
        {event.venue}, {formatDateTime(event.startsAt)}
      </p>
      <form noValidate onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
        {booking.isError && <Alert>{errorMessage(booking.error)}</Alert>}
        <TextField
          label="Tickets"
          type="number"
          inputMode="numeric"
          min={1}
          max={event.seatsAvailable}
          step={1}
          value={ticketsInput}
          error={ticketsError}
          hint={`${formatPrice(event.priceInCents)} each`}
          onChange={(changeEvent) => setTicketsInput(changeEvent.target.value)}
        />
        <p className="flex items-baseline justify-between border-t-2 border-dashed border-line pt-4">
          <span className="font-semibold">Total</span>
          <span className="font-display text-3xl font-bold">
            {Number.isInteger(tickets) && tickets > 0 ? formatPrice(event.priceInCents * tickets) : '-'}
          </span>
        </p>
        <Button type="submit" variant="primary" disabled={booking.isPending}>
          {booking.isPending ? 'Booking' : 'Confirm booking'}
        </Button>
      </form>
    </Dialog>
  );
}

function validateTickets(tickets: number, seatsAvailable: number): string | undefined {
  if (!Number.isInteger(tickets) || tickets < 1) return 'Choose at least 1 ticket';
  if (tickets > seatsAvailable) {
    return seatsAvailable === 1 ? 'Only 1 seat is left' : `Only ${seatsAvailable} seats are left`;
  }
  return undefined;
}
