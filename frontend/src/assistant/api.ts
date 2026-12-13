import { apiRequest } from '../api/client';
import type { Booking, BookingWithEvent, TicketedEvent } from '../api/types';

export interface AssistantHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface BookingProposal {
  event: TicketedEvent;
  tickets: number;
  totalInCents: number;
}

export interface CancellationProposal {
  booking: BookingWithEvent;
}

export interface AssistantAnswer {
  message: string;
  events?: TicketedEvent[];
  bookingProposal?: BookingProposal;
  bookings?: BookingWithEvent[];
  cancellationProposal?: CancellationProposal;
}

export function sendAssistantMessage(message: string, history: AssistantHistoryMessage[]) {
  return apiRequest<AssistantAnswer>('/api/assistant/messages', {
    method: 'POST',
    body: { message, history: history.slice(-12) },
  });
}

export function confirmAssistantBooking(proposal: BookingProposal) {
  return apiRequest<Booking>('/api/assistant/bookings/confirm', {
    method: 'POST',
    body: { eventId: proposal.event.id, tickets: proposal.tickets },
  });
}
