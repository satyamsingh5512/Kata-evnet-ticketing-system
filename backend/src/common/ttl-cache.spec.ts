import { TtlCache } from './ttl-cache.js';

describe('TtlCache', () => {
  let now: number;
  const clock = () => now;

  beforeEach(() => {
    now = 1_000;
  });

  it('loads a value once and serves it from memory until it expires', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, maxEntries: 10, clock });
    const load = vi.fn().mockResolvedValue('fresh');

    await cache.getOrLoad('key', load);
    now += 99;
    await cache.getOrLoad('key', load);

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('loads again once the entry has expired', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, maxEntries: 10, clock });
    const load = vi.fn().mockResolvedValueOnce('first').mockResolvedValueOnce('second');

    await cache.getOrLoad('key', load);
    now += 100;

    expect(await cache.getOrLoad('key', load)).toBe('second');
  });

  it('shares one load between callers that ask at the same time', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, maxEntries: 10, clock });
    const load = vi.fn().mockResolvedValue('value');

    const results = await Promise.all([cache.getOrLoad('key', load), cache.getOrLoad('key', load)]);

    expect(results).toEqual(['value', 'value']);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('does not keep a failed load, so the next caller retries', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, maxEntries: 10, clock });
    const load = vi.fn().mockRejectedValueOnce(new Error('database down')).mockResolvedValueOnce('recovered');

    await expect(cache.getOrLoad('key', load)).rejects.toThrow('database down');

    expect(await cache.getOrLoad('key', load)).toBe('recovered');
  });

  it('drops the oldest entry when full', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, maxEntries: 2, clock });
    const load = vi.fn(async () => 'value');

    await cache.getOrLoad('a', load);
    await cache.getOrLoad('b', load);
    await cache.getOrLoad('c', load);
    await cache.getOrLoad('a', load);

    expect(load).toHaveBeenCalledTimes(4);
  });

  it('forgets everything on clear', async () => {
    const cache = new TtlCache<string>({ ttlMs: 100, maxEntries: 10, clock });
    const load = vi.fn().mockResolvedValue('value');

    await cache.getOrLoad('key', load);
    cache.clear();
    await cache.getOrLoad('key', load);

    expect(load).toHaveBeenCalledTimes(2);
  });

  it('never caches when the TTL is 0', async () => {
    const cache = new TtlCache<string>({ ttlMs: 0, maxEntries: 10, clock });
    const load = vi.fn().mockResolvedValue('value');

    await cache.getOrLoad('key', load);
    await cache.getOrLoad('key', load);

    expect(load).toHaveBeenCalledTimes(2);
  });
});
