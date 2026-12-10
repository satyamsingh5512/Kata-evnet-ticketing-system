import { ConflictException, Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../common/prisma-errors.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateEventInput } from './event.schemas.js';

export const publicEventFields = {
  id: true,
  code: true,
  name: true,
  venue: true,
  category: true,
  startsAt: true,
  priceInCents: true,
  seatsAvailable: true,
} as const;

@Injectable()
export class EventsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateEventInput) {
    try {
      return await this.prisma.event.create({ data: input, select: publicEventFields });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(`Event code ${input.code} is already in use`);
      throw error;
    }
  }
}
