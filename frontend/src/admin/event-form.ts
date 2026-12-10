import type { EventCategory, TicketedEvent } from '../api/types';
import type { FieldErrors } from '../auth/validation';

// Form values as typed. Price is in rupees; startsAt is a datetime-local string in local time.
export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  price: string;
  seats: string;
}

export type EventPayload = Omit<TicketedEvent, 'id' | 'seatsAvailable'> & { seatsAvailable?: number };

type Mode = 'create' | 'edit';

export const blankEventForm: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: 'CONCERT',
  startsAt: '',
  price: '',
  seats: '',
};

export function toFormValues(event: TicketedEvent): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toLocalInputValue(event.startsAt),
    price: String(event.priceInCents / 100),
    seats: String(event.seatsAvailable),
  };
}

export function validateEventForm(values: EventFormValues, mode: Mode): FieldErrors<keyof EventFormValues> {
  const errors: FieldErrors<keyof EventFormValues> = {};
  if (!/^[A-Za-z0-9-]{3,20}$/.test(values.code.trim())) errors.code = 'Use 3 to 20 letters, digits or dashes';
  if (!values.name.trim()) errors.name = 'Enter a name';
  if (!values.venue.trim()) errors.venue = 'Enter a venue';
  if (!values.startsAt) errors.startsAt = 'Pick a date and time';
  else if (new Date(values.startsAt) <= new Date()) errors.startsAt = 'Pick a time in the future';
  if (values.price === '' || Number(values.price) < 0) errors.price = 'Enter a price of 0 or more';
  if (mode === 'create' && !isWholeNumber(values.seats)) errors.seats = 'Enter a whole number of seats';
  return errors;
}

export function toEventPayload(values: EventFormValues, mode: Mode): EventPayload {
  const payload: EventPayload = {
    code: values.code.trim(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    startsAt: new Date(values.startsAt).toISOString(),
    priceInCents: Math.round(Number(values.price) * 100),
  };
  // Seats are only set on create; afterwards they change through bookings and Add seats.
  if (mode === 'create') payload.seatsAvailable = Number(values.seats);
  return payload;
}

function isWholeNumber(value: string): boolean {
  return /^\d+$/.test(value.trim());
}

function toLocalInputValue(isoDate: string): string {
  const date = new Date(isoDate);
  const pad = (part: number) => String(part).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
