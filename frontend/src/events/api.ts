import { apiRequest } from '../api/client';
import type { Booking, Page, TicketedEvent } from '../api/types';
import { type EventFilters, toSearchParams } from './filters';

export function fetchEvents(filters: EventFilters, page: number, pageSize?: number) {
  return apiRequest<Page<TicketedEvent>>(`/api/events/search?${toSearchParams(filters, page, pageSize)}`);
}

export function bookTickets(eventId: string, tickets: number) {
  return apiRequest<Booking>(`/api/events/${eventId}/book`, { method: 'POST', body: { tickets } });
}
