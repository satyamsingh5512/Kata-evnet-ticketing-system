import { ConflictException, Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../common/prisma-errors.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateEventInput, EventSearch } from './event.schemas.js';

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

  async findUpcoming(search: EventSearch) {
    const where = buildSearchFilter(search, new Date());
    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        select: publicEventFields,
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        skip: (search.page - 1) * search.pageSize,
        take: search.pageSize,
      }),
      this.prisma.event.count({ where }),
    ]);
    return { items, total, page: search.page, pageSize: search.pageSize };
  }

  async create(input: CreateEventInput) {
    try {
      return await this.prisma.event.create({ data: input, select: publicEventFields });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException(`Event code ${input.code} is already in use`);
      throw error;
    }
  }
}

// Every filter is optional; unset ones become `undefined`, which Prisma ignores.
function buildSearchFilter(search: EventSearch, now: Date): Prisma.EventWhereInput {
  const startsAfter = search.from && search.from > now ? search.from : now;
  return {
    startsAt: { gt: startsAfter, lte: search.to },
    name: search.name ? { contains: search.name, mode: 'insensitive' } : undefined,
    venue: search.venue ? { contains: search.venue, mode: 'insensitive' } : undefined,
    category: search.category,
    priceInCents: { gte: search.minPriceInCents, lte: search.maxPriceInCents },
  };
}
