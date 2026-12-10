import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { isRecordNotFound, isUniqueViolation } from '../common/prisma-errors.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateEventInput, EventSearch, UpdateEventInput } from './event.schemas.js';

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
      throw translateWriteError(error, input.code);
    }
  }

  async update(id: string, input: UpdateEventInput) {
    try {
      return await this.prisma.event.update({ where: { id }, data: input, select: publicEventFields });
    } catch (error) {
      throw translateWriteError(error, input.code);
    }
  }

  async addSeats(id: string, seats: number) {
    try {
      // An atomic increment, so it is safe while bookings are taking seats at the same time.
      return await this.prisma.event.update({
        where: { id },
        data: { seatsAvailable: { increment: seats } },
        select: publicEventFields,
      });
    } catch (error) {
      throw translateWriteError(error);
    }
  }

  remove(id: string): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      // Lock the event row first. Bookings take seats by updating this same row, so no new
      // booking can slip in between the check below and the delete.
      const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM events WHERE id = ${id} FOR UPDATE`;
      if (locked.length === 0) throw new NotFoundException('Event not found');

      const confirmedBookings = await tx.booking.count({ where: { eventId: id, status: 'CONFIRMED' } });
      if (confirmedBookings > 0) {
        throw new ConflictException('This event has confirmed bookings and cannot be deleted');
      }

      await tx.booking.deleteMany({ where: { eventId: id } });
      await tx.event.delete({ where: { id } });
    });
  }
}

function translateWriteError(error: unknown, code?: string): unknown {
  if (isUniqueViolation(error)) return new ConflictException(`Event code ${code} is already in use`);
  if (isRecordNotFound(error)) return new NotFoundException('Event not found');
  return error;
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
