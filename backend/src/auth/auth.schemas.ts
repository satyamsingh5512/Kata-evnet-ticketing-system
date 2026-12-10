import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email('must be a valid email'));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(100),
  email,
  password: z.string('is required').min(8, 'must be at least 8 characters').max(72),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string('is required').min(1, 'is required'),
});

export type LoginInput = z.infer<typeof loginSchema>;
