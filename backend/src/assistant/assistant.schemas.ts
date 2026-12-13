import { z } from 'zod';
import { EventCategory } from '../generated/prisma/enums.js';

export const assistantMessageSchema = z.object({
  message: z.string().trim().min(1, 'message is required').max(2_000, 'message can be at most 2,000 characters'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(2_000),
      }),
    )
    .max(12, 'history can contain at most 12 messages')
    .default([]),
});

export type AssistantMessageInput = z.infer<typeof assistantMessageSchema>;

export const confirmAssistantBookingSchema = z.object({
  eventId: z.uuid('eventId must be a UUID'),
  tickets: z.number().int('tickets must be a whole number').min(1).max(10),
});

export type ConfirmAssistantBookingInput = z.infer<typeof confirmAssistantBookingSchema>;

export const searchEventsToolSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    venue: z.string().trim().min(1).max(120).optional(),
    category: z.enum(EventCategory).optional(),
    from: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
    to: z.iso.datetime({ offset: true }).transform((value) => new Date(value)).optional(),
    minPriceInCents: z.number().int().min(0).optional(),
    maxPriceInCents: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((search) => !search.from || !search.to || search.from <= search.to, { message: 'from must be before to' })
  .refine(
    (search) =>
      search.minPriceInCents === undefined ||
      search.maxPriceInCents === undefined ||
      search.minPriceInCents <= search.maxPriceInCents,
    { message: 'minPriceInCents must not be above maxPriceInCents' },
  );

export const proposeBookingToolSchema = z
  .object({
    eventId: z.uuid('eventId must be a UUID'),
    tickets: z.number().int().min(1).max(10),
  })
  .strict();

// No arguments at all: the user always comes from the JWT, so a model-supplied userId is rejected.
export const listMyBookingsToolSchema = z.object({}).strict();

export const proposeCancellationToolSchema = z
  .object({
    bookingId: z.uuid('bookingId must be a UUID'),
  })
  .strict();
