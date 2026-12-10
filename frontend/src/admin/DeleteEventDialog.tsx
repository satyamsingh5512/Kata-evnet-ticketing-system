import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { TicketedEvent } from '../api/types';
import { errorMessage } from '../lib/errors';
import { formatDateTime } from '../lib/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { deleteEvent } from './api';

interface DeleteEventDialogProps {
  event: TicketedEvent;
  onClose: () => void;
  onDeleted: (message: string) => void;
}

export function DeleteEventDialog({ event, onClose, onDeleted }: DeleteEventDialogProps) {
  const queryClient = useQueryClient();
  const deletion = useMutation({
    mutationFn: () => deleteEvent(event.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      onDeleted(`Deleted ${event.name}.`);
    },
  });

  return (
    <Dialog title={`Delete ${event.name}?`} onClose={onClose}>
      <p>
        {event.code}, {event.venue}, {formatDateTime(event.startsAt)}. This cannot be undone. Events with confirmed
        bookings cannot be deleted.
      </p>
      {deletion.isError && (
        <div className="mt-4">
          <Alert>{errorMessage(deletion.error)}</Alert>
        </div>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button onClick={onClose}>Keep event</Button>
        <Button variant="primary" disabled={deletion.isPending} onClick={() => deletion.mutate()}>
          Delete event
        </Button>
      </div>
    </Dialog>
  );
}
