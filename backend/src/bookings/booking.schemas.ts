import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z.number('must be a whole number').int('must be a whole number').min(1, 'must be at least 1'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
