import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/client';
import type { Page, TicketedEvent } from '../api/types';

export function EventsPage() {
  useQuery({
    queryKey: ['events'],
    queryFn: () => apiRequest<Page<TicketedEvent>>('/api/events/search'),
  });

  return <h1 className="font-display text-5xl font-bold uppercase">Upcoming events</h1>;
}
