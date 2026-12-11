import { BadGatewayException, ConflictException, Inject, Injectable } from '@nestjs/common';
import { BookingsService } from '../bookings/bookings.service.js';
import { EventsService } from '../events/events.service.js';
import { ASSISTANT_GATEWAY, type AssistantGateway } from './assistant.gateway.js';
import {
  proposeBookingToolSchema,
  searchEventsToolSchema,
  type AssistantMessageInput,
  type ConfirmAssistantBookingInput,
} from './assistant.schemas.js';
import type {
  AssistantAnswer,
  BookingProposal,
  ModelToolCall,
  ModelToolResult,
  ModelTurn,
  TicketedEventForAssistant,
} from './assistant.types.js';

const MAX_TOOL_ITERATIONS = 4;
const TOOL_RESULT_LIMIT = 5;

@Injectable()
export class AssistantService {
  constructor(
    @Inject(ASSISTANT_GATEWAY) private readonly gateway: AssistantGateway,
    private readonly events: EventsService,
    private readonly bookings: BookingsService,
  ) {}

  async reply(input: AssistantMessageInput): Promise<AssistantAnswer> {
    const turns: ModelTurn[] = [
      ...input.history.map((message): ModelTurn => ({ role: message.role, text: message.text })),
      { role: 'user', text: input.message },
    ];
    let foundEvents: TicketedEventForAssistant[] | undefined;
    let bookingProposal: BookingProposal | undefined;

    for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
      const reply = await this.gateway.complete({ turns });
      if (reply.toolCalls.length === 0) {
        return {
          message: reply.text?.trim() || 'I could not prepare an answer. Please try again.',
          ...(foundEvents && { events: foundEvents }),
          ...(bookingProposal && { bookingProposal }),
        };
      }

      turns.push({ role: 'assistant', toolCalls: reply.toolCalls });
      const results: ModelToolResult[] = [];
      for (const call of reply.toolCalls) {
        const outcome = await this.executeTool(call);
        results.push(outcome.result);
        if (outcome.events) foundEvents = outcome.events;
        if (outcome.proposal) bookingProposal = outcome.proposal;
      }
      turns.push({ role: 'tool', results });
    }

    throw new BadGatewayException('The assistant used too many tool steps. Please ask a simpler question.');
  }

  confirmBooking(userId: string, input: ConfirmAssistantBookingInput) {
    return this.bookings.book({ userId, eventId: input.eventId, tickets: input.tickets });
  }

  private async executeTool(call: ModelToolCall): Promise<ToolOutcome> {
    try {
      if (call.name === 'search_events') return await this.searchEvents(call);
      if (call.name === 'propose_booking') return await this.proposeBooking(call);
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
}

interface ToolOutcome {
  result: ModelToolResult;
  events?: TicketedEventForAssistant[];
  proposal?: BookingProposal;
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
