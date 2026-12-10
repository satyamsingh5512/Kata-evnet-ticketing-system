import { z } from 'zod';
import { EventCategory } from '../generated/prisma/enums.js';

const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,20}$/, 'must be 3 to 20 letters, digits or dashes');

const futureDate = z.iso
  .datetime({ offset: true, message: 'must be an ISO date and time' })
  .transform((value) => new Date(value))
  .refine((date) => date > new Date(), 'must be in the future');

const wholeAmount = z.number().int('must be a whole number').min(0, 'cannot be negative');

export const createEventSchema = z.object({
  code,
  name: z.string().trim().min(1, 'is required').max(120),
  venue: z.string().trim().min(1, 'is required').max(120),
  category: z.enum(EventCategory),
  startsAt: futureDate,
  priceInCents: wholeAmount,
  seatsAvailable: wholeAmount,
});

export type CreateEventInput = z.infer<typeof createEventSchema>;

export const eventSearchSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50, 'can be at most 50').default(20),
});

export type EventSearch = z.infer<typeof eventSearchSchema>;
