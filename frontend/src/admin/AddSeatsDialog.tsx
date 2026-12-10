import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import type { TicketedEvent } from '../api/types';
import { errorMessage } from '../lib/errors';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextField } from '../ui/TextField';
import { addSeats } from './api';

interface AddSeatsDialogProps {
  event: TicketedEvent;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function AddSeatsDialog({ event, onClose, onSaved }: AddSeatsDialogProps) {
  const queryClient = useQueryClient();
  const [seatsInput, setSeatsInput] = useState('');
  const [seatsError, setSeatsError] = useState<string>();

  const adding = useMutation({
    mutationFn: () => addSeats(event.id, Number(seatsInput)),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      onSaved(`${updated.name} now has ${updated.seatsAvailable} seats available.`);
    },
  });

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    const seats = Number(seatsInput);
    const error = Number.isInteger(seats) && seats >= 1 ? undefined : 'Add at least 1 seat';
    setSeatsError(error);
    if (!error) adding.mutate();
  }

  return (
    <Dialog title={`Add seats to ${event.name}`} onClose={onClose}>
      <p className="text-ink-muted">Currently {event.seatsAvailable} seats available.</p>
      <form noValidate onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
        {adding.isError && <Alert>{errorMessage(adding.error)}</Alert>}
        <TextField
          label="Seats to add"
          type="number"
          min="1"
          step="1"
          value={seatsInput}
          error={seatsError}
          onChange={(changeEvent) => setSeatsInput(changeEvent.target.value)}
        />
        <Button type="submit" variant="primary" disabled={adding.isPending}>
          Add seats
        </Button>
      </form>
    </Dialog>
  );
}
