import type { EventCategory } from '../generated/prisma/client.js';

export interface TicketedEventForAssistant {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceInCents: number;
  seatsAvailable: number;
}

export interface BookingProposal {
  event: TicketedEventForAssistant;
  tickets: number;
  totalInCents: number;
}

export interface AssistantAnswer {
  message: string;
  events?: TicketedEventForAssistant[];
  bookingProposal?: BookingProposal;
}

export interface ModelToolCall {
  id?: string;
  name: string;
  args: Record<string, unknown>;
}

export interface ModelToolResult {
  id?: string;
  name: string;
  response: Record<string, unknown>;
}

export type ModelTurn =
  | { role: 'user' | 'assistant'; text: string }
  | { role: 'assistant'; toolCalls: ModelToolCall[] }
  | { role: 'tool'; results: ModelToolResult[] };

export interface ModelReply {
  text?: string;
  toolCalls: ModelToolCall[];
}
