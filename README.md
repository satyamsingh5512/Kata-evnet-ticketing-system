# Box Office: Event Ticket Booking System

A full-stack ticket booking app built for the Incubyte TDD kata (brief: [`docs/assignment.md`](docs/assignment.md)).
Users register, browse and search upcoming events, book tickets and cancel their bookings. Admins
create, edit and delete events and add seats.

The part that matters most in a ticketing system is that two people can never buy the same seat.
Booking and cancellation are written so that this holds under concurrent requests, and there are
tests that fire 30 bookings at 10 seats at the same moment to prove it.

|          |                                                                                                             |
| -------- | ----------------------------------------------------------------------------------------------------------- |
| Backend  | NestJS 12 (ESM), TypeScript, Prisma 7, PostgreSQL                                                           |
| Frontend | React 19, Vite 8, Tailwind CSS 4, TanStack Query, React Router 7                                            |
| Tests    | Vitest, Supertest and an embedded PostgreSQL for the API; Testing Library for the UI; Playwright end to end |

## Screenshots

| Events (desktop)                                                                        | Events (phone)                                                     |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| ![Upcoming events as ticket stubs with search and filters](docs/screenshots/events.png) | ![The same page at 375px wide](docs/screenshots/events-mobile.png) |

| Featured events carousel                                                                                  | Gemini booking assistant                                                                                      |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| ![Rotating featured events marquee with pause and event controls](docs/screenshots/featured-carousel.png) | ![Gemini booking assistant with starter prompts and message composer](docs/screenshots/booking-assistant.png) |

| Booking                                                                            | My bookings                                              |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------- |
| ![Booking dialog with ticket count and total](docs/screenshots/booking-dialog.png) | ![A cancelled booking](docs/screenshots/my-bookings.png) |

| Manage events (admin)                                                                    | New event form (admin)                                              |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| ![Admin table with edit, add seats and delete](docs/screenshots/admin-manage-events.png) | ![Admin form for a new event](docs/screenshots/admin-new-event.png) |

The screenshots are taken by the Playwright journey (`npm run test:e2e`). Events whose code starts
with `DEMO-` are made-up sample data from `npm run seed:demo -w backend`. Event photos are CC0 images
from StockSnap, credited in `frontend/public/images/events/CREDITS.md`.

## Running it locally

Needs Node.js 22.12 or newer and npm 11. With npm 9 or 10 use `npx npm@11` in place of `npm` for
the install step (npm 9 crashes on this workspace layout). Docker is optional.

```bash
npm install                                   # installs backend, frontend and e2e tooling
cp backend/.env.example backend/.env          # then set JWT_SECRET and ADMIN_PASSWORD
# To use the assistant, create a Google AI Studio key and set GEMINI_API_KEY in backend/.env.
# Keep it on the backend. Never put it in a VITE_* variable.

# Database: pick one
npm run db -w backend                         # embedded Postgres on :5433, no Docker needed (keep it running)
docker compose up -d                          # or Postgres 18 in Docker on the same port

npm run db:migrate -w backend                 # apply migrations
npm run seed -w backend                       # create the admin from ADMIN_EMAIL / ADMIN_PASSWORD
npm run seed:demo -w backend                  # optional: six sample events

npm run dev -w backend                        # API on http://localhost:3000/api
npm run dev -w frontend                       # app on http://localhost:5173 (proxies /api to :3000)
```

Log in with the admin email and password from `backend/.env`, or register a normal account. Create
the optional Gemini key in [Google AI Studio](https://aistudio.google.com/apikey); the app never sends
that key to the browser.

### Tests

```bash
npm test -w backend          # 126 unit and integration tests; starts its own throwaway Postgres
npm test -w frontend         # 59 component tests
npm run test:cov -w backend  # with coverage (HTML in backend/coverage)
npm run test:cov -w frontend
npm run test:e2e             # Playwright; needs the API running with the admin seeded
npm run lint                 # type-checks both apps
npm run bench:queries -w backend   # query timings on 200k events (see docs/scaling.md)
npm run bench:api -w backend       # HTTP load test with and without the cache
```

The latest full run is in [`docs/test-report.md`](docs/test-report.md): 188 tests passing
(126 backend, 59 frontend, 3 end to end).
Coverage: backend 91.4% statements / 76.7% branches, frontend 93.3% / 90.7%.

## API

All routes are under `/api`. Everything except register and login needs `Authorization: Bearer <token>`.

| Method | Path                          | Who        | Notes                                                                                                                       |
| ------ | ----------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/auth/register`              | anyone     | `{ name, email, password }`. Always creates a USER.                                                                         |
| POST   | `/auth/login`                 | anyone     | Returns `{ accessToken, user }`. Token lasts 1 day. 10 attempts per minute per client.                                      |
| GET    | `/events`                     | logged in  | Upcoming events, soonest first. `?page&pageSize` (max 50). Totals above 1,000 come back as 1000 with `isTotalCapped: true`. |
| GET    | `/events/search`              | logged in  | Same plus `name`, `venue`, `category`, `from`, `to`, `minPriceInCents`, `maxPriceInCents`.                                  |
| POST   | `/events`                     | admin      | `{ code, name, venue, category, startsAt, priceInCents, seatsAvailable }`                                                   |
| PUT    | `/events/:id`                 | admin      | Any of the above except `seatsAvailable`.                                                                                   |
| DELETE | `/events/:id`                 | admin      | Refused while the event has confirmed bookings.                                                                             |
| POST   | `/events/:id/add-seats`       | admin      | `{ seats }`                                                                                                                 |
| POST   | `/events/:id/book`            | logged in  | `{ tickets }`                                                                                                               |
| GET    | `/bookings/me`                | logged in  | The caller's bookings with their events, newest first.                                                                      |
| POST   | `/bookings/:id/cancel`        | owner only | Before the event starts, once.                                                                                              |
| POST   | `/assistant/messages`         | logged in  | `{ message, history }`; Gemini may search events, prepare a booking, list the caller's own bookings or prepare a cancellation. It never books or cancels. 20 requests/minute/client. |
| POST   | `/assistant/bookings/confirm` | logged in  | `{ eventId, tickets }`; explicit user confirmation through the atomic booking service.                                      |

Errors always have a readable `message`: 400 invalid input, 401 not logged in, 403 not an admin,
404 not found, 409 conflicts with the current state (duplicate code, not enough seats, event
started, already cancelled).

## How it is built

### Process

I followed Incubyte's [Bee](https://github.com/incubyte/ai-plugins/tree/main/bee) workflow: spec,
then plan, then build one slice at a time test-first. Bee is a Claude Code / Copilot CLI plugin, so
it cannot run inside Kiro; its skill files (clean-code, tdd-practices, spec-writing,
architecture-patterns and others, MIT licensed) are in `.kiro/skills/` and the steps were followed by hand.

- [`docs/specs/ticket-booking-spec.md`](docs/specs/ticket-booking-spec.md): acceptance criteria per
  slice, ticked only when a passing test covers them, plus every decision the brief left open.
- [`docs/plans/ticket-booking-plan.md`](docs/plans/ticket-booking-plan.md): structure per slice and an
  escalation log of where the plan changed during the build.
- Git history: each behaviour is a `test:` commit that fails, then a `feat:` commit that passes, then
  `refactor:` where it helped. Commit bodies say why the test failed and what changed.

### Backend

MVC with one pure rules module. Controllers only deal with HTTP, services hold the rules, Prisma is
the data layer. Booking rules that need no database (`booking-rules.ts`) are plain functions with
their own unit tests. There are no repository interfaces: there is one database and nothing to swap,
and the integration tests run against real Postgres instead of mocks.

- **Validation** happens at the edge with Zod schemas through Nest 12's built-in Standard Schema pipe.
- **Auth** is a global guard, so new routes are protected unless marked `@Public()`. A second guard
  checks `@AdminOnly()`. Register never reads a role; the admin comes from `npm run seed`.
- **Money** is stored as integer paise (`priceInCents`) so totals never hit floating point rounding.

### Featured carousel and Gemini assistant

The marquee uses the first five upcoming events and category-based CSS compositions, not fictional
posters. It rotates every six seconds, pauses on hover or keyboard focus, has a visible Pause control,
and starts paused when the browser requests reduced motion.

The assistant uses Google's official `@google/genai` SDK and Gemini function calling. Google's
[function-calling guide](https://ai.google.dev/gemini-api/docs/function-calling) describes the same
application-controlled pattern: the model selects a declared function and supplies structured
arguments; the application validates and executes it. Here Gemini receives only two tools:
`search_events` and side-effect-free `propose_booking`.

Chat can never write a booking. A proposal shows current seats and an estimated total, and only a
separate Confirm booking button calls `/assistant/bookings/confirm`. That endpoint takes the user id
from the verified JWT and calls the same atomic booking service as the normal Book button. It ignores
model/client prices and re-checks the event start, current price and seats in PostgreSQL. Model
arguments are Zod-validated; conversation size, tool loops and result counts are bounded; event text
is treated as untrusted data; Gemini failures return one stable error. Set `GEMINI_API_KEY` only on
the backend. Without it the page remains visible and messages return a clear 503.

Content in this subsection was rephrased from the linked Google documentation for licensing compliance.

### Concurrency

- **Booking** is one SQL statement: a CTE whose
  `UPDATE events SET seats_available = seats_available - n WHERE id = ? AND seats_available >= n AND starts_at > now()`
  takes the seats and whose `INSERT` records the booking from the updated row. Postgres locks the
  row, so parallel bookings queue and each re-checks the seat count. If no row changed, the event
  is read once to explain why. The total uses the price on the locked row.
- **Cancellation** is the same pattern on the booking (`WHERE owner AND status = 'CONFIRMED' AND
event not started`), then an atomic increment of the seats. Two simultaneous cancels return seats once.
- **Delete** locks the event row with `SELECT ... FOR UPDATE` before checking for confirmed
  bookings, so a booking cannot slip in between.
- **Database constraints** back all of this up: a unique index on the event code (so concurrent
  creates with one code give one event), and `CHECK` constraints that seats, prices and totals are
  never negative.
- **Evidence**: `test/bookings.e2e-spec.ts` sends 30 parallel bookings at 10 seats and expects
  exactly 10 confirmed, 20 rejected and 0 seats left. While building it I swapped in a
  read-then-write version to check the test was meaningful: it sold 30 tickets for 10 seats and the
  test failed (noted in commit `4b55e87`).

### Frontend

The design direction is in [`DESIGN.md`](DESIGN.md): a printed ticket stub is the one visual motif,
with condensed display type and a single red accent for primary actions. Contrast ratios there are
measured. Every data view has loading, empty and error states; dialogs trap focus and close on
Escape; status is never shown by colour alone; tap targets are at least 44px.

### Decisions worth knowing

Full list in the spec. In short: event lists need login (the brief marks them protected), "upcoming"
means not started yet, admins cannot overwrite seat counts with PUT (only add seats), events with
confirmed bookings cannot be deleted, and someone else's booking returns 404 rather than 403 so ids
cannot be probed.

### What I would add next

Not built, on purpose (see "Out of scope" in the spec): payments, seat holds with an expiry during
checkout, refresh tokens, and an admin view of past events.

## Scaling and performance

Every change was measured on 200k events and 500k bookings, and kept only if the numbers improved.
Full tables, the reasoning and what comes next are in [`docs/scaling.md`](docs/scaling.md).

| Measure (one API process)          |                Start |                               Now |
| ---------------------------------- | -------------------: | --------------------------------: |
| `GET /api/events`, 50 connections  | 95 req/s, p99 693 ms |            1,152 req/s, p99 67 ms |
| `search?name=rock`, 50 connections |  31 req/s, p99 2.3 s |            1,360 req/s, p99 52 ms |
| Booking on one hot event           |       143 bookings/s | 872 bookings/s, seat counts exact |
| Listing while 10 clients log in    | 37 req/s, p99 955 ms |              579 req/s, p99 64 ms |
| Paging a search, pages 2 to 10     |      131 ms per page |                  10.7 ms per page |

How: trigram GIN and composite indexes for search; a list cache that never caches seat counts;
booking as one SQL statement so a hot event's row lock is short; one count per search shared across
pages and capped at 1,000 ("1,000+"); scrypt password hashing on the thread pool instead of bcrypt on
the event loop, with old hashes upgraded on login; a rate limit on login and register; gzip; and a
health check for load balancers.

## My AI Usage

### Tools

- **Kiro** (agentic assistant in the terminal, running Claude) for the whole build. Every commit it
  helped with carries `Co-authored-by: Kiro <kiro@users.noreply.github.com>`.
- **Bee by Incubyte**: its skills and process (spec, plan, slice-by-slice TDD) guided the work.
- **antislop** skill for the UI, to keep the design from looking generic.

### How I used them

- Analysing the brief and the recruiter's tips, and comparing stacks within the allowed list.
- Drafting the spec and plan in Bee's format, including the open decisions listed above.
- Writing each failing test from the acceptance criteria, then the code to pass it, and running the
  suite before every commit.
- Checking assumptions instead of trusting them: running the concurrency tests against a deliberately
  broken read-then-write booking, reading Prisma's SQL log to confirm cancellation is one `UPDATE`,
  and measuring colour contrast instead of guessing.
- Driving the real app in a browser with Playwright to verify the journey and take the screenshots.

### Reflection

[Write this part yourself before submitting: what AI sped up, where you had to correct or question
it, and what you would do differently. The interview will ask about it.]

The full, unedited AI chat history is in [`prompts/`](prompts/).
