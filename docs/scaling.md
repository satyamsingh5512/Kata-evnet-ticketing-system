# Scaling notes

Every change here was measured before and after on a large dataset, and only kept when the
numbers justified it. Both benchmarks start their own throwaway Postgres, so anyone can rerun them:

```bash
npm run bench:queries -w backend   # EXPLAIN ANALYZE on 200k events, 20k users, 500k bookings
npm run bench:api -w backend       # autocannon, 50 connections, 10 s per endpoint, one API process
```

Numbers below are from one laptop run (Node 22, PostgreSQL 18, embedded). They show relative
change; absolute numbers will differ on other hardware.

## Where the time went

On 200k events the listing queries themselves were already fast on the `starts_at` index (under
1 ms for a page). The cost was elsewhere:

- the `count(*)` for the page total, which scans every matching row: 22 to 75 ms per request;
- substring search (`ILIKE '%term%'`), which a btree index cannot serve: 72 ms when few rows match;
- bookings on one popular event, which all queue on that event's row lock.

## 1. Indexes

| Query (200k events) | Before | After | Index used after |
|---|---:|---:|---|
| Search name with few matches | 72.1 ms | 4.7 ms | `events_name_trgm_idx` (GIN, pg_trgm) |
| Count by category + price range | 17.7 ms | 6.8 ms | `events_category_starts_at_idx` |
| List page 1 / page 50 | 0.07 / 0.50 ms | unchanged | `events_starts_at_idx` |
| A user's bookings | 0.07 ms | unchanged | `bookings_user_id_booked_at_idx` |
| Confirmed bookings for an event | 0.19 ms | unchanged | `bookings_event_id_status_idx` |

Added in `prisma/migrations/*_add_search_indexes`: trigram GIN indexes on `name` and `venue`, and
`(category, starts_at)`. For common terms Postgres still prefers walking `starts_at` in order and
stopping after 20 matches, which is the right plan.

## 2. Caching the list, never the seats

`EventListCache` keeps each list or search page (filter, sort, count) in memory for 30 seconds
(`EVENT_LIST_CACHE_TTL_MS`). Seat counts are not cached: every response reads `seats_available`
and `starts_at` for that page's ids by primary key, so a user never sees a stale seat count, and
events deleted or started since caching drop off. Admin create, update and delete clear the cache.
Concurrent misses for one key share a single database load, so a burst of identical searches does
not stampede Postgres.

| Endpoint (200k events, 50 connections) | No cache | Cache |
|---|---:|---:|
| `GET /api/events` | 95 req/s, p99 693 ms | 618 req/s, p99 219 ms |
| `GET /api/events/search?name=rock` | 31 req/s, p99 2291 ms | 769 req/s, p99 110 ms |
| `GET /api/events/search?category=…&price range` | 195 req/s, p99 678 ms | 940 req/s, p99 69 ms |

Tests in `test/events.e2e-spec.ts` ("event list caching") pin the freshness rules.

**Limit:** the cache is per process. With several API instances, an admin edit made on one
instance reaches the others within the TTL. Seat counts are unaffected.

## 3. Booking a hot event

Booking now runs as one SQL statement: a CTE whose `UPDATE ... WHERE seats_available >= n` takes
the seats and whose `INSERT` records the booking from the updated row. The event's row lock is held
for one round trip instead of a three-step interactive transaction.

| 50 connections booking 1 ticket each on one event | Bookings/s | p99 |
|---|---:|---:|
| Interactive transaction (update, read price, insert) | 143 | 825 ms |
| Single statement | 642 | 118 ms |

In both runs, seats left plus tickets booked equalled the starting seats exactly. The 30-buyers-
for-10-seats test still passes.

## 4. Smaller pieces

- **gzip**: responses are compressed for clients that accept it. A list of 8 events went from
  2,040 to 767 bytes.
- **Health check**: `GET /api/health` (public) runs `SELECT 1` and answers 503 when the database is
  down, so a load balancer can drop a broken instance.
- **Stateless API**: JWT auth and no server sessions, so instances can be added behind a load
  balancer without sticky sessions.

## Not built, and when it would be worth it

| Idea | Why not yet | When |
|---|---|---|
| Shared cache (Redis) | Needs another service to run and test; the per-process cache already gave 6 to 25x. | Several instances where admin edits must show everywhere at once. |
| Approximate counts | The cached count already avoids the 22 to 75 ms count on most requests. | Millions of events, where even a cache miss count is too slow. |
| Keyset pagination | Page 50 takes 0.5 ms today. | Users paging deep into very large result sets. |
| Read replicas | One database handles these loads with room to spare. | Read traffic outgrows one primary. |
| Booking queue / waiting room | 640 bookings/s on a single event with exact seat counts. | Ticket drops with far more buyers than that per second. |
| Rate limiting on login and booking | Out of scope in the spec. | Before going public. |
