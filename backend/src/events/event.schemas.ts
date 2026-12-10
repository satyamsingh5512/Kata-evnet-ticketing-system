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

// Seats are left out on purpose: they change only through bookings, cancellations and add-seats.
export const updateEventSchema = createEventSchema.omit({ seatsAvailable: true }).partial().strict();

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export const addSeatsSchema = z.object({
  seats: z.number('must be a whole number').int('must be a whole number').min(1, 'must be at least 1'),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;

const optionalDate = z.iso
  .datetime({ offset: true, message: 'must be an ISO date and time' })
  .transform((value) => new Date(value))
  .optional();

const optionalAmount = z.coerce.number().int('must be a whole number').min(0, 'cannot be negative').optional();

export const eventSearchSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50, 'can be at most 50').default(20),
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.enum(EventCategory).optional(),
    from: optionalDate,
    to: optionalDate,
    minPriceInCents: optionalAmount,
    maxPriceInCents: optionalAmount,
  })
  .refine((search) => !search.from || !search.to || search.from <= search.to, {
    message: 'from must be before to',
    path: ['from'],
  })
  .refine(
    (search) =>
      search.minPriceInCents === undefined ||
      search.maxPriceInCents === undefined ||
      search.minPriceInCents <= search.maxPriceInCents,
    { message: 'minPriceInCents must not be above maxPriceInCents', path: ['minPriceInCents'] },
  );

export type EventSearch = z.infer<typeof eventSearchSchema>;
