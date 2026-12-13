import { BadGatewayException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { BookingsService } from '../bookings/bookings.service.js';
import { EventsService } from '../events/events.service.js';
import { ASSISTANT_GATEWAY, type AssistantGateway } from './assistant.gateway.js';
import {
  listMyBookingsToolSchema,
  proposeBookingToolSchema,
  proposeCancellationToolSchema,
  searchEventsToolSchema,
  type AssistantMessageInput,
  type ConfirmAssistantBookingInput,
} from './assistant.schemas.js';
import type {
  AssistantAnswer,
  BookingForAssistant,
  BookingProposal,
  CancellationProposal,
  ModelToolCall,
  ModelToolResult,
  ModelTurn,
  TicketedEventForAssistant,
} from './assistant.types.js';

const MAX_TOOL_ITERATIONS = 4;
const TOOL_RESULT_LIMIT = 5;
const BOOKING_RESULT_LIMIT = 10;

@Injectable()
export class AssistantService {
  constructor(
    @Inject(ASSISTANT_GATEWAY) private readonly gateway: AssistantGateway,
    private readonly events: EventsService,
    private readonly bookings: BookingsService,
  ) {}

  async reply(userId: string, input: AssistantMessageInput): Promise<AssistantAnswer> {
    const turns: ModelTurn[] = [
      ...input.history.map((message): ModelTurn => ({ role: message.role, text: message.text })),
      { role: 'user', text: input.message },
    ];
    let foundEvents: TicketedEventForAssistant[] | undefined;
    let bookingProposal: BookingProposal | undefined;
    let ownBookings: BookingForAssistant[] | undefined;
    let cancellationProposal: CancellationProposal | undefined;

    for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
      const reply = await this.gateway.complete({ turns });
      if (reply.toolCalls.length === 0) {
        return {
          message: reply.text?.trim() || 'I could not prepare an answer. Please try again.',
          ...(foundEvents && { events: foundEvents }),
          ...(bookingProposal && { bookingProposal }),
          ...(ownBookings && { bookings: ownBookings }),
          ...(cancellationProposal && { cancellationProposal }),
        };
      }

      turns.push({ role: 'assistant', toolCalls: reply.toolCalls });
      const results: ModelToolResult[] = [];
      for (const call of reply.toolCalls) {
        const outcome = await this.executeTool(call, userId);
        results.push(outcome.result);
        if (outcome.events) foundEvents = outcome.events;
        if (outcome.proposal) bookingProposal = outcome.proposal;
        if (outcome.bookings) ownBookings = outcome.bookings;
        if (outcome.cancellation) cancellationProposal = outcome.cancellation;
      }
      turns.push({ role: 'tool', results });
    }

    throw new BadGatewayException('The assistant used too many tool steps. Please ask a simpler question.');
  }

  confirmBooking(userId: string, input: ConfirmAssistantBookingInput) {
    return this.bookings.book({ userId, eventId: input.eventId, tickets: input.tickets });
  }

  // The user id always comes from the JWT, never from the model's arguments.
  private async executeTool(call: ModelToolCall, userId: string): Promise<ToolOutcome> {
    try {
      if (call.name === 'search_events') return await this.searchEvents(call);
      if (call.name === 'propose_booking') return await this.proposeBooking(call);
      if (call.name === 'list_my_bookings') return await this.listMyBookings(call, userId);
      if (call.name === 'propose_cancellation') return await this.proposeCancellation(call, userId);
      return { result: toolError(call, `Unknown tool: ${call.name}`) };
    } catch (error) {
      return { result: toolError(call, readableError(error)) };
    }
  }

  private async searchEvents(call: ModelToolCall): Promise<ToolOutcome> {
    const search = searchEventsToolSchema.parse(call.args);
    const page = await this.events.findUpcoming({ ...search, page: 1, pageSize: TOOL_RESULT_LIMIT });
    const events = page.items.slice(0, TOOL_RESULT_LIMIT);
    return {
      events,
      result: toolOutput(call, {
        events: events.map(serializeEvent),
        matchCount: page.total,
        isMatchCountCapped: page.isTotalCapped,
      }),
    };
  }

  private async proposeBooking(call: ModelToolCall): Promise<ToolOutcome> {
    const input = proposeBookingToolSchema.parse(call.args);
    const event = await this.events.findUpcomingById(input.eventId);
    if (input.tickets > event.seatsAvailable) {
      throw new ConflictException(`Only ${event.seatsAvailable} seats are left for this event`);
    }
    const proposal = { event, tickets: input.tickets, totalInCents: event.priceInCents * input.tickets };
    return {
      proposal,
      result: toolOutput(call, {
        proposal: { ...proposal, event: serializeEvent(event) },
        instruction: 'No booking was created. The customer must press Confirm booking.',
      }),
    };
  }

  private async listMyBookings(call: ModelToolCall, userId: string): Promise<ToolOutcome> {
    listMyBookingsToolSchema.parse(call.args);
    const bookings = (await this.bookings.findForUser(userId)).slice(0, BOOKING_RESULT_LIMIT);
    return {
      bookings,
      result: toolOutput(call, { bookings: bookings.map(serializeBooking) }),
    };
  }

  private async proposeCancellation(call: ModelToolCall, userId: string): Promise<ToolOutcome> {
    const { bookingId } = proposeCancellationToolSchema.parse(call.args);
    // Looking only among the caller's own bookings means someone else's id reads as not found.
    const booking = (await this.bookings.findForUser(userId)).find((ownBooking) => ownBooking.id === bookingId);
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.status === 'CANCELLED') throw new ConflictException('This booking is already cancelled');
    if (booking.event.startsAt <= new Date()) {
      throw new ConflictException('This event has already started, so the booking cannot be cancelled');
    }

    return {
      cancellation: { booking },
      result: toolOutput(call, {
        proposal: serializeBooking(booking),
        instruction: 'Nothing was cancelled. The customer must press Confirm cancellation.',
      }),
    };
  }
}

interface ToolOutcome {
  result: ModelToolResult;
  events?: TicketedEventForAssistant[];
  proposal?: BookingProposal;
  bookings?: BookingForAssistant[];
  cancellation?: CancellationProposal;
}

function toolOutput(call: ModelToolCall, output: Record<string, unknown>): ModelToolResult {
  return { id: call.id, name: call.name, response: { output } };
}

function toolError(call: ModelToolCall, error: string): ModelToolResult {
  return { id: call.id, name: call.name, response: { error } };
}

function readableError(error: unknown): string {
  if (error && typeof error === 'object' && 'issues' in error) {
    const issues = (error as { issues: Array<{ path: PropertyKey[]; message: string }> }).issues;
    return issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`).join('. ');
  }
  return error instanceof Error ? error.message : 'Tool execution failed';
}

function serializeEvent(event: TicketedEventForAssistant) {
  return { ...event, startsAt: event.startsAt.toISOString() };
}

function serializeBooking(booking: BookingForAssistant) {
  return { ...booking, bookedAt: booking.bookedAt.toISOString(), event: serializeEvent(booking.event) };
}
