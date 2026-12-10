import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { EVENT_CATEGORIES, type TicketedEvent } from '../api/types';
import type { FieldErrors } from '../auth/validation';
import { hasErrors } from '../auth/validation';
import { errorMessage } from '../lib/errors';
import { formatCategory } from '../lib/format';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextField } from '../ui/TextField';
import { createEvent, updateEvent } from './api';
import { blankEventForm, type EventFormValues, toEventPayload, toFormValues, validateEventForm } from './event-form';

interface EventFormDialogProps {
  // Leave out to create a new event.
  event?: TicketedEvent;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function EventFormDialog({ event, onClose, onSaved }: EventFormDialogProps) {
  const mode = event ? 'edit' : 'create';
  const queryClient = useQueryClient();
  const [values, setValues] = useState<EventFormValues>(event ? toFormValues(event) : blankEventForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<keyof EventFormValues>>({});
  const update = (field: keyof EventFormValues, value: string) => setValues({ ...values, [field]: value });

  const save = useMutation({
    mutationFn: () => {
      const payload = toEventPayload(values, mode);
      return event ? updateEvent(event.id, payload) : createEvent(payload);
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      onSaved(event ? `Saved ${saved.name}.` : `Created ${saved.name}.`);
    },
  });

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    const errors = validateEventForm(values, mode);
    setFieldErrors(errors);
    if (!hasErrors(errors)) save.mutate();
  }

  return (
    <Dialog title={event ? `Edit ${event.name}` : 'New event'} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        {save.isError && <Alert>{errorMessage(save.error)}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Code" hint="For example ROCK-01" value={values.code} error={fieldErrors.code} onChange={(e) => update('code', e.target.value)} />
          <div className="flex flex-col gap-1">
            <label htmlFor="event-category" className="font-semibold">
              Category
            </label>
            <select
              id="event-category"
              value={values.category}
              onChange={(e) => update('category', e.target.value)}
              className="min-h-11 rounded border-2 border-ink/70 bg-card px-2"
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {formatCategory(category)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <TextField label="Name" value={values.name} error={fieldErrors.name} onChange={(e) => update('name', e.target.value)} />
        <TextField label="Venue" value={values.venue} error={fieldErrors.venue} onChange={(e) => update('venue', e.target.value)} />
        <TextField
          label="Date and time"
          type="datetime-local"
          value={values.startsAt}
          error={fieldErrors.startsAt}
          onChange={(e) => update('startsAt', e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Price (₹)"
            type="number"
            min="0"
            step="0.01"
            value={values.price}
            error={fieldErrors.price}
            onChange={(e) => update('price', e.target.value)}
          />
          {mode === 'create' && (
            <TextField
              label="Seats"
              type="number"
              min="0"
              step="1"
              value={values.seats}
              error={fieldErrors.seats}
              onChange={(e) => update('seats', e.target.value)}
            />
          )}
        </div>
        <Button type="submit" variant="primary" disabled={save.isPending}>
          {event ? 'Save changes' : 'Create event'}
        </Button>
      </form>
    </Dialog>
  );
}
