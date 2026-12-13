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

## System design, in plain words

### What it does

Box Office is a place to find something to do in your city and get a seat for it. You open the
home page, pick your city, scroll past movies, comedy nights, concerts and matches, and when
something catches your eye you book tickets. Later you can see what you have booked and cancel if
your plans change. Admins put events on sale, fix their details and add seats when a venue opens
more space. There is also a chat assistant in the corner that can do the same things for you if
you would rather just ask.

### The pieces

```
  Browser (React app)
  ├── Discovery home page ──── reads a local mock catalog (movies, themed rows)
  ├── Events, bookings, admin ─┐
  └── Assistant widget ────────┤  HTTPS, JSON, Bearer token
                               ▼
  API (NestJS)  controller ─► service ─► Prisma ─► PostgreSQL
                    │             │
                    │             └─► Gemini (only from the assistant service)
                    └── guards: logged in? admin? rate limit?
```

There are three layers on the server, and each has one job. **Controllers** read the HTTP request
and send back a response. **Services** hold the rules: can this person cancel, are there enough
seats, has the event started. **Prisma** talks to PostgreSQL. A controller never decides a business
rule, and a service never looks at HTTP headers.

### What happens when you press Book

1. The browser sends `POST /api/events/:id/book` with how many tickets you want and your login token.
2. A global guard checks the token. No valid token, no entry.
3. The request body is checked against a schema (whole number, 1 to 10 tickets). Bad input stops here.
4. The booking service runs **one SQL statement**. It says, in effect: "take these seats from this
   event, but only if there are still enough and the show has not started, and in the same breath
   write the booking". PostgreSQL locks that one event row while it does this.
5. If two hundred people press Book at the same second, they queue on that lock one after another,
   and each one re-checks the seat count against the latest number. Nobody can ever buy a seat that
   is already gone, and nobody waits long, because the lock is held for one short statement.
6. If nothing changed, the service reads the event once to tell you why: sold out, only 2 left, or
   already started.

Cancelling works the same way in reverse: one conditional update flips the booking to cancelled
(only if it is yours, still confirmed and the show has not started), then the seats go back.

### How the assistant stays safe

The assistant is Gemini with four tools it is allowed to call: search events, list your bookings,
propose a booking and propose a cancellation. All four only read. None of them can buy or cancel
anything. When it proposes something, you see a card with the details and a Confirm button, and it
is that button, not the chat, that calls the normal booking or cancel endpoint. Your identity always
comes from your login token, never from what the model says, so it cannot be talked into showing or
cancelling someone else's booking. Its arguments are validated, its loops are capped, and anything
written inside event names is treated as data, not instructions.

### Where the landing page gets its data

The discovery home page (movies, ratings, Laughter Therapy, Outdoor Events and so on) reads a local
mock catalog, `frontend/src/discover/catalog.json`. It is loaded with a dynamic import, so it arrives
as its own small file and the page shows skeletons while it loads. Picking a city filters every row
and is remembered in the browser. Movies, activities and offers are sample data. The themed events (Laughter
Therapy, Outdoor Events, Top Games & Sports) become real, bookable events once you run
`npm run seed:discover -w backend`; their Book tickets button opens them in the events list.
Every link has a real page behind it, and a test walks the links two clicks deep to keep it that way. Everything you can actually book comes from the real API: the "Recommended events" row
for signed-in users, and the Events, Plays and Sports links, which open `/events`.

### Choices I made, and what they cost

- **PostgreSQL over a document store**, because the whole promise is "never oversell", and a single
  conditional `UPDATE` with a row lock and `CHECK` constraints gives that guarantee in one place.
- **A JWT in the browser** keeps the API stateless and easy to scale out. The cost is that a token
  cannot be revoked before it expires (1 day). Refresh tokens are the next step.
- **Mock data for movies** keeps the landing page rich without inventing a movies backend the brief
  never asked for. The cost is that it is clearly a demo there, and the page says so in its footer.
- **No payment step.** A booking is confirmed straight away. A real system would hold seats for a few
  minutes during checkout and release them if payment fails.

## Screenshots

| Discovery home page                                                                    | Phone, with the bottom tab bar                                                |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| ![Home page with hero carousel and Recommended Movies](docs/screenshots/discover-home.png) | ![Home page at 390px with hamburger and tab bar](docs/screenshots/discover-mobile.png) |

| City picker                                                                          | Assistant widget                                                                     |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| ![Popup grid of popular cities](docs/screenshots/discover-city-picker.png)           | ![Corner chat panel with suggestions](docs/screenshots/assistant-widget.png)         |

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
from StockSnap, credited in `frontend/public/images/events/CREDITS.md`. Photos on the discovery page
are seeded placeholders from [Picsum](https://picsum.photos) (Unsplash-licensed), and every movie
title, rating and promo on it is invented.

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
npm run seed:discover -w backend              # optional: makes the home page's themed events bookable

npm run dev -w backend                        # API on http://localhost:3000/api
npm run dev -w frontend                       # app on http://localhost:5173 (proxies /api to :3000)
```

Log in with the admin email and password from `backend/.env`, or register a normal account. Create
the optional Gemini key in [Google AI Studio](https://aistudio.google.com/apikey); the app never sends
that key to the browser.

### Tests

```bash
npm test -w backend          # 134 unit and integration tests; starts its own throwaway Postgres
npm test -w frontend         # 95 component tests
npm run test:cov -w backend  # with coverage (HTML in backend/coverage)
npm run test:cov -w frontend
npm run test:e2e             # Playwright; needs the API running with the admin seeded
npm run lint                 # type-checks both apps
npm run bench:queries -w backend   # query timings on 200k events (see docs/scaling.md)
npm run bench:api -w backend       # HTTP load test with and without the cache
```

The latest full run is in [`docs/test-report.md`](docs/test-report.md): 232 tests passing
(134 backend, 95 frontend, 3 end to end).
Coverage: backend 92.3% statements / 80.9% branches, frontend 88.4% / 83.4%.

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
arguments; the application validates and executes it. Here Gemini receives four read-only tools:
`search_events`, `propose_booking`, `list_my_bookings` and `propose_cancellation`.

Chat can never write a booking or cancel one. A proposal shows current seats and an estimated total,
and only a separate Confirm booking button calls `/assistant/bookings/confirm`; a cancellation
proposal's Confirm cancellation button calls the normal `/bookings/:id/cancel`. Both take the user id
from the verified JWT and call the same atomic services as the rest of the app. The confirm endpoint
ignores model/client prices and re-checks the event start, current price and seats in PostgreSQL. Model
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

The design direction is in [`DESIGN.md`](DESIGN.md). Every page shares one header: a sticky navbar
with search suggestions and a city picker, a dark secondary nav, and on phones a hamburger menu and
a bottom tab bar. Motion uses CSS scroll-driven animations and the View Transitions API, and all of
it switches off under `prefers-reduced-motion`. Every data view has loading, empty and error states;
dialogs and popups close on Escape; carousels have Pause controls and keyboard-reachable arrows and
dots; status is never shown by colour alone.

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

> This is my own reflection. Rewrite it in your words before submitting; the interview will ask about it.

AI changed the pace of the work, not the thinking behind it. The spec, the open decisions and the
slice order were things I set and could defend; the assistant was fastest at the mechanical middle,
turning an agreed acceptance criterion into a failing test and then the code to pass it, and at
reaching for an API I half-remembered.

Where I had to push back mattered more than where it helped. It would have been happy to assume the
concurrency was fine, so I made it prove the opposite: run the 30-bookings-at-10-seats test against a
deliberately naive read-then-write booking and watch it oversell. I also caught it drifting toward
things I had not asked for, like copying a real site's assets or reaching for MongoDB when the whole
guarantee rested on a SQL row lock, and I said no. Twice it wrote tests that passed by luck, one
sharing database state between files and one racing a real timer, and I only trusted them once they
passed repeatably.

What I would do differently: insist on test isolation up front rather than discovering flaky tests
late, and keep the README numbers in step with the code instead of fixing them in a batch at the end.
The main lesson is that the assistant is only as good as the checks you hold it to. Left alone it
produces plausible code; made to measure, reproduce and prove, it produces code I am willing to
sign my name to.

The full, unedited AI chat history is in [`prompts/`](prompts/).
