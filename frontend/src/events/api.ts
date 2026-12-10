import { apiRequest } from '../api/client';
import type { Page, TicketedEvent } from '../api/types';
import { type EventFilters, toSearchParams } from './filters';

export function fetchEvents(filters: EventFilters, page: number) {
  return apiRequest<Page<TicketedEvent>>(`/api/events/search?${toSearchParams(filters, page)}`);
}
