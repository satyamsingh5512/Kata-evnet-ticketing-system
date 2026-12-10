import { apiRequest } from '../api/client';
import type { TicketedEvent } from '../api/types';
import type { EventPayload } from './event-form';

export function createEvent(payload: EventPayload) {
  return apiRequest<TicketedEvent>('/api/events', { method: 'POST', body: payload });
}

export function updateEvent(eventId: string, payload: EventPayload) {
  return apiRequest<TicketedEvent>(`/api/events/${eventId}`, { method: 'PUT', body: payload });
}

export function addSeats(eventId: string, seats: number) {
  return apiRequest<TicketedEvent>(`/api/events/${eventId}/add-seats`, { method: 'POST', body: { seats } });
}

export function deleteEvent(eventId: string) {
  return apiRequest<void>(`/api/events/${eventId}`, { method: 'DELETE' });
}
