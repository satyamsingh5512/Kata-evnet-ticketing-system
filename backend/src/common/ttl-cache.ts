interface TtlCacheOptions {
  ttlMs: number;
  maxEntries: number;
  clock?: () => number;
}

interface Entry<V> {
  value: Promise<V>;
  expiresAt: number;
}

// Per-process cache. It stores the promise rather than the value, so callers that arrive
// while a load is running wait for that load instead of starting their own.
export class TtlCache<V> {
  private readonly entries = new Map<string, Entry<V>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly clock: () => number;

  constructor({ ttlMs, maxEntries, clock = Date.now }: TtlCacheOptions) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.clock = clock;
  }

  getOrLoad(key: string, load: () => Promise<V>): Promise<V> {
    if (this.ttlMs <= 0) return load();

    const cached = this.entries.get(key);
    if (cached && cached.expiresAt > this.clock()) return cached.value;

    const value = load();
    this.entries.delete(key);
    this.entries.set(key, { value, expiresAt: this.clock() + this.ttlMs });
    this.evictOldestIfFull();
    value.catch(() => {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
    });
    return value;
  }

  clear() {
    this.entries.clear();
  }

  private evictOldestIfFull() {
    if (this.entries.size <= this.maxEntries) return;
    // Maps keep insertion order, so the first key is the oldest write.
    const oldestKey = this.entries.keys().next().value;
    if (oldestKey !== undefined) this.entries.delete(oldestKey);
  }
}
