// Shapes returned by the backend API.

export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface TicketedEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  priceInCents: number;
  seatsAvailable: number;
}

export interface Page<T> {
  items: T[];
  total: number;
  // True when there are more matches than `total`; the server stops counting at a cap.
  isTotalCapped: boolean;
  page: number;
  pageSize: number;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  totalInCents: number;
  status: BookingStatus;
  bookedAt: string;
}

export interface BookingWithEvent extends Booking {
  event: TicketedEvent;
}
