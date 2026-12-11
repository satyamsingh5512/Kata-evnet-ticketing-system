import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { isRecordNotFound, isUniqueViolation } from '../common/prisma-errors.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { type CachedEvent, EventListCache } from './event-list-cache.js';
import type { CreateEventInput, EventSearch, UpdateEventInput } from './event.schemas.js';
import { publicEventFields } from './event.fields.js';

// Exact totals up to this many matches; beyond it the API reports "1,000+". Counting every
// match on a large search costs tens of milliseconds and nobody pages that far.
const TOTAL_CAP = 1000;

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly listCache: EventListCache,
  ) {}

  async findUpcoming(search: EventSearch) {
    const { page, pageSize, ...filters } = search;
    // Independent queries, so they run in parallel on two pooled connections.
    const [cachedItems, matching] = await Promise.all([
      this.listCache.pages.getOrLoad(JSON.stringify(search), () => this.queryPage(search)),
      this.listCache.totals.getOrLoad(JSON.stringify(filters), () => this.countMatching(search)),
    ]);
    const items = await this.withCurrentSeats(cachedItems);
    const isTotalCapped = matching > TOTAL_CAP;
    return { items, total: isTotalCapped ? TOTAL_CAP : matching, isTotalCapped, page, pageSize };
  }

  private queryPage(search: EventSearch): Promise<CachedEvent[]> {
    const { seatsAvailable: _seatsAreReadFresh, ...cachedFields } = publicEventFields;
    return this.prisma.event.findMany({
      where: buildSearchFilter(search, new Date()),
      select: cachedFields,
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
      skip: (search.page - 1) * search.pageSize,
      take: search.pageSize,
    });
  }

  // Counts one row past the cap, so the database can stop early on huge result sets and we
  // still know whether the cap was hit.
  private countMatching(search: EventSearch): Promise<number> {
    return this.prisma.event.count({ where: buildSearchFilter(search, new Date()), take: TOTAL_CAP + 1 });
  }

  async findUpcomingById(id: string) {
    const event = await this.prisma.event.findFirst({
      where: { id, startsAt: { gt: new Date() } },
      select: publicEventFields,
    });
    if (!event) throw new NotFoundException('Event not found or already started');
    return event;
  }

  // A primary-key lookup for at most one page of ids. It keeps seat counts exact and drops
  // events that were deleted or have started since the page was cached.
  private async withCurrentSeats(items: CachedEvent[]) {
    if (items.length === 0) return [];
    const current = await this.prisma.event.findMany({
      where: { id: { in: items.map((event) => event.id) }, startsAt: { gt: new Date() } },
      select: { id: true, seatsAvailable: true },
    });
    const seatsById = new Map(current.map((event) => [event.id, event.seatsAvailable]));
    return items
      .filter((event) => seatsById.has(event.id))
      .map((event) => ({ ...event, seatsAvailable: seatsById.get(event.id)! }));
  }

  async create(input: CreateEventInput) {
    try {
      const created = await this.prisma.event.create({ data: input, select: publicEventFields });
      this.listCache.clear();
      return created;
    } catch (error) {
      throw translateWriteError(error, input.code);
    }
  }

  async update(id: string, input: UpdateEventInput) {
    try {
      const updated = await this.prisma.event.update({ where: { id }, data: input, select: publicEventFields });
      this.listCache.clear();
      return updated;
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

  async remove(id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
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
    // Cleared after commit; clearing inside the transaction would let a concurrent request
    // re-cache the event before the delete is visible.
    this.listCache.clear();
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
