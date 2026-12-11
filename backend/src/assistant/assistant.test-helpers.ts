import { vi } from 'vitest';
import type { TicketedEventForAssistant } from './assistant.types.js';
import { AssistantService } from './assistant.service.js';

export function anAssistantEvent(overrides: Partial<TicketedEventForAssistant> = {}): TicketedEventForAssistant {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    code: 'ROCK-01',
    name: 'Rock Night',
    venue: 'Phoenix Arena, Pune',
    category: 'CONCERT',
    startsAt: new Date(Date.now() + 86_400_000),
    priceInCents: 150000,
    seatsAvailable: 40,
    ...overrides,
  };
}

export function modelCall(name: string, args: Record<string, unknown>) {
  return { text: undefined, toolCalls: [{ id: 'call-1', name, args }] };
}

export function modelText(text: string) {
  return { text, toolCalls: [] };
}

export function createAssistantService() {
  const gateway = { complete: vi.fn() };
  const events = {
    findUpcoming: vi.fn().mockResolvedValue({ items: [], total: 0, isTotalCapped: false, page: 1, pageSize: 5 }),
    findUpcomingById: vi.fn(),
  };
  const bookings = { book: vi.fn() };
  const service = new AssistantService(gateway as never, events as never, bookings as never);
  return { service, gateway, events, bookings };
}
