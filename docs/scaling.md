# Scaling and performance

Every change here was measured before and after on a large dataset, and only kept when the
numbers justified it. The benchmarks start their own throwaway Postgres, so anyone can rerun them:

```bash
npm run bench:queries -w backend    # EXPLAIN ANALYZE on 200k events, 20k users, 500k bookings
npm run bench:api -w backend        # autocannon: list, search and hot-event booking, cache off vs on
npm run build -w backend && node backend/scripts/benchmark-hotspots.js   # paging and logins under load
```

Numbers are from one laptop (12 cores, Node 22, PostgreSQL 18 embedded, API, database and load
generator on the same machine). Read them as relative change.

## Results

| Measure (200k events, one API process) | Start | Now |
|---|---:|---:|
| `GET /api/events`, 50 connections, cache off | 95 req/s, p99 693 ms | 480 req/s, p99 276 ms |
| `GET /api/events`, 50 connections, cache on | n/a | 1,152 req/s, p99 67 ms |
| `search?name=rock`, cache on | 31 req/s (no cache), p99 2.3 s | 1,360 req/s, p99 52 ms |
| Booking on one hot event, 50 connections | 143 bookings/s, p99 825 ms | 872 bookings/s, p99 81 ms |
| `GET /api/events` while 10 connections log in | 37 req/s, p99 955 ms | 579 req/s, p99 64 ms |
| Paging `search?name=rock`, pages 2 to 10, cold cache | 131 ms per page | 10.7 ms per page |

After every booking run, seats left plus tickets booked equalled the starting seats exactly.

## What was done, in the order it was found

### 1. Indexes for search (B-tree and trigram GIN)
Name and venue search compile to `ILIKE '%term%'`, which a B-tree cannot serve. A `pg_trgm` GIN
index splits text into three-letter pieces and finds candidate rows from those.

| Query | Before | After |
|---|---:|---:|
| Search name with few matches | 72.1 ms | 4.7 ms (`events_name_trgm_idx`) |
| Count by category + price range | 17.7 ms | 6.8 ms (`events_category_starts_at_idx`) |

Plain listing was already under 1 ms on the `starts_at` index. For common terms Postgres still
walks `starts_at` in order and stops after 20 matches, which is the better plan there.

### 2. Cache the list, never the seats
`EventListCache` keeps list and search pages in memory for 30 s (`EVENT_LIST_CACHE_TTL_MS`). Every
response then reads `seats_available` for that page's ids by primary key, so seat counts are always
exact, and deleted or started events drop off. Admin create, update and delete clear the cache.
Callers that miss on the same key at the same time share one load (no cache stampede).

### 3. Book in one SQL statement
Bookings on a popular event queue on that event's row lock. Booking was an interactive transaction
of three round trips; it is now one CTE (`UPDATE ... WHERE seats_available >= n RETURNING` feeding an
`INSERT`), so the lock lasts one round trip. 143 to 642 bookings/s when added; 872 in the final run.

### 4. Count once per search, not once per page
The page cache key includes the page number, so every new page re-ran `count(*)`. Totals now have
their own cache keyed by filters only, and the page query and count run in parallel on two pooled
connections. Pages 2 to 10 of `name=rock`: 131 to 44 ms.

### 5. Stop counting at 1,000
`count(*)` over every match took 22 ms (all upcoming events) to 69 ms (`name=rock`). Counting a
`LIMIT 1001` subquery takes 0.36 ms and 8.6 ms. Past 1,000 matches the API returns
`total: 1000, isTotalCapped: true` and the pager shows "Page N of M+". Cold page 1 of `name=rock`:
546 to 189 ms.

### 6. Password hashing off the event loop
`bcryptjs` is pure JavaScript, so each 68 ms hash blocked every other request: list traffic fell from
415 to 37 req/s while 10 clients logged in. Passwords now use Node's built-in `crypto.scrypt`
(OWASP's N=2^14, r=8, p=5, 16 MiB), which runs on the libuv thread pool. Hashes are stored as
`$scrypt$ln=14,r=8,p=5$salt$key`, compared with `timingSafeEqual`, and old bcrypt hashes are upgraded
on the next successful login. Raising the thread pool from 4 to 8 made results worse on this
machine, so the default stays.

### 7. Rate limit on login and register
Each password check costs about 145 ms of hashing, so unlimited login attempts are a cheap way to
exhaust the API (and make guessing cheap). `@nestjs/throttler` allows 10 attempts per client per
minute (`AUTH_RATE_LIMIT_PER_MINUTE`), then answers 429 with `Retry-After`.

### Smaller pieces
- **gzip** for clients that accept it (a list of 8 events: 2,040 to 767 bytes).
- **`GET /api/health`** (public, runs `SELECT 1`, 503 when the database is down) for load balancers.
- **Stateless API** (JWT, no server sessions), so instances can be added without sticky sessions.

## Practices followed throughout
- **Measure, then change.** Each change above started from a benchmark number, and the commit that
  made it records before and after.
- **The database guards correctness.** Seat changes are single conditional statements; unique and
  `CHECK` constraints catch anything the code misses. Caching never touches seat counts.
- **Every cache has an owner and an expiry.** Clear on the writes this instance sees, TTL for the
  ones it cannot see, and tests that pin what may be stale.
- **Stable ordering.** Lists sort by `(starts_at, id)` so pages never repeat or skip rows when two
  events start at the same time.
- **Select only the columns the API returns**, and integer money (paise), never floats.

## Known limits, and what would come next

| Idea | Why not yet | When it would pay off |
|---|---|---|
| Shared cache and rate limits (Redis) | Another service to run and test. Today both are per process. | Several instances where admin edits must show everywhere at once and limits must be global. |
| Keyset (cursor) pagination | Page 50 takes 0.5 ms; offsets cost more the deeper you go. | Users or crawlers paging very deep. |
| Full-text search with ranking (`tsvector`) | The spec asks for "name contains", which trigram serves; full-text matches whole words and ranks by relevance. | When results should be ordered by relevance rather than date. |
| Read replicas | One database handles these loads. | Read traffic outgrows one primary. |
| Booking queue or waiting room | 870 bookings/s on one event with exact counts. | Ticket drops with far more buyers per second than that. |
| Trust-proxy setting for the rate limiter | Needed only behind a reverse proxy. | At deployment. |
