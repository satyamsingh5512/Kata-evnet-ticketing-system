import { Injectable } from '@nestjs/common';
import { TtlCache } from '../common/ttl-cache.js';
import type { EventCategory } from '../generated/prisma/client.js';

export interface CachedEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  priceInCents: number;
}

export interface CachedEventPage {
  items: CachedEvent[];
  total: number;
}

const DEFAULT_TTL_MS = 30_000;

// Caches the expensive part of a list or search (filter, sort, count) per instance. Seat
// counts are never cached; EventsService reads them fresh for every response.
@Injectable()
export class EventListCache extends TtlCache<CachedEventPage> {
  constructor() {
    super({ ttlMs: Number(process.env.EVENT_LIST_CACHE_TTL_MS ?? DEFAULT_TTL_MS), maxEntries: 500 });
  }
}
