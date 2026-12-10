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

const DEFAULT_TTL_MS = 30_000;

// Caches the expensive parts of a list or search per instance. Seat counts are never cached;
// EventsService reads them fresh for every response.
@Injectable()
export class EventListCache {
  private readonly ttlMs = Number(process.env.EVENT_LIST_CACHE_TTL_MS ?? DEFAULT_TTL_MS);

  // Keyed by filters plus page, so each page is cached on its own.
  readonly pages = new TtlCache<CachedEvent[]>({ ttlMs: this.ttlMs, maxEntries: 500 });

  // Keyed by filters only: the total is the same on every page, and counting is the slow
  // part, so paging deeper reuses the count from the first page.
  readonly totals = new TtlCache<number>({ ttlMs: this.ttlMs, maxEntries: 500 });

  clear() {
    this.pages.clear();
    this.totals.clear();
  }
}
