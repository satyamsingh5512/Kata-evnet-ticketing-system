# Plan: Event Ticket Booking System

Spec: `docs/specs/ticket-booking-spec.md`. Format follows Bee's `/bee:planner`: structure and
decisions per slice, no method bodies.

## Global header

**Architecture: MVC with a pure rules module.** Bee's `architecture-patterns` skill says onion is
overkill for CRUD and MVC is the default for APIs. The only complex part is booking, so its rules
live in plain functions (`booking-rules.ts`) with no Nest or Prisma imports, unit tested in
isolation. Dependency direction: controller -> service -> `PrismaService`. Services may call
`booking-rules`; nothing calls back up.

**No repository interfaces.** There is one database and no second implementation (YAGNI). Services
use `PrismaService` directly. Integration tests run against a real embedded Postgres instead of mocks.

**Lexicon:** `User`, `Role` (USER, ADMIN), `Event`, `EventCategory`, `Booking`, `BookingStatus`
(CONFIRMED, CANCELLED), `seatsAvailable`, `priceInCents`, `totalInCents`, `startsAt`, `bookedAt`.

**Module layout (backend/src):**
```
auth/      auth.controller, auth.service, auth.guard, roles.guard, roles.decorator, current-user.decorator
events/    events.controller, events.service, event.schemas
bookings/  bookings.controller, bookings.service, booking-rules, booking.schemas
prisma/    prisma.service, prisma.module
common/    zod-body pipe, prisma error mapping
```

**Validation:** Zod schemas at the controller boundary through one small `ZodValidationPipe`.
Services trust their input.

**Test strategy for the whole plan:** each backend slice gets one e2e spec file in `backend/test/`
that drives the HTTP API with Supertest against embedded Postgres (`test/global-setup.ts`). Pure
rules get unit specs next to the code. Tables are truncated before each test. Frontend slices use
Vitest + React Testing Library with `fetch` mocked at the API client boundary.

**Commit rhythm per behaviour:** `test:` (red, suite fails for the right reason) -> `feat:` (green)
-> optional `refactor:`. Every commit carries the Kiro co-author trailer.

## Slice 1: Register
- **Structure:** `AuthController.register(body: RegisterInput): Promise<PublicUser>`,
  `AuthService.register(input: RegisterInput): Promise<PublicUser>`.
- **Control flow:** normalise email to lower case -> hash with bcrypt (cost 10) -> insert -> on
  unique violation (Prisma `P2002`) throw `ConflictException('Email is already registered')`.
  Role is never read from input.
- **Schema:** `User { id, name, email @unique, passwordHash, role @default(USER), createdAt }`.
- **Tests:** `test/auth.e2e-spec.ts`. Checks the stored hash is not the password.
- **Standards:** clean-code: errors at boundaries; human-clean-code: no business logic in controller.

## Slice 2: Log in
- **Structure:** `AuthService.login(input): Promise<{ accessToken, user }>`; `AuthGuard` verifies
  `Authorization: Bearer <jwt>` and sets `request.user = { id, role }`.
- **Control flow:** find by email -> compare hash -> same `UnauthorizedException('Invalid email or
  password')` for both failure branches. JWT payload `{ sub, role }`, expiry 1 day.
- **Tests:** extend `test/auth.e2e-spec.ts`. The guard is proven through a protected route
  (`GET /api/events`, added as an empty list in this slice).
- **Floor:** auth. Review security at the end.

## Slice 3: Admin creates an event
- **Structure:** `@Roles('ADMIN')` + `RolesGuard`; `EventsService.create(input): Promise<Event>`.
- **Schema:** `Event { id, code @unique, name, venue, category, startsAt, priceInCents, seatsAvailable, createdAt, updatedAt }`
  plus `CHECK (seats_available >= 0)` and `CHECK (price_in_cents >= 0)` in the migration SQL.
- **Control flow:** code upper-cased by the schema transform -> insert -> `P2002` maps to
  `ConflictException('Event code ROCK-01 is already in use')`. The unique index, not a pre-check,
  decides duplicates, so two concurrent creates cannot both win.
- **Tests:** `test/events.e2e-spec.ts`, including two parallel creates with one code.

## Slice 4: Browse upcoming events
- **Structure:** `EventsService.findUpcoming(query: EventSearch): Promise<Page<Event>>`.
- **Control flow:** `where startsAt > now`, `orderBy startsAt asc`, `skip/take`, plus `count`.
- **Schema:** index on `startsAt`.

## Slice 5: Search events
- **Structure:** same `findUpcoming` with optional filters; `GET /api/events/search` and
  `GET /api/events` share it. Declare the `search` route before `:id`.
- **Control flow:** build one Prisma `where` from the filters (name `contains`, insensitive; venue
  `contains`, insensitive; category equals; `startsAt` gte/lte; `priceInCents` gte/lte).
- **Validation:** query schema rejects min > max and from > to.

## Slice 6: Admin updates and deletes an event
- **Structure:** `EventsService.update(id, input)`, `EventsService.remove(id)`.
- **Control flow (delete):** inside a transaction, count confirmed bookings -> if any, throw
  `ConflictException` -> else delete. `P2025` maps to `NotFoundException`.
- **Update schema** omits `seatsAvailable` on purpose (see spec decisions).

## Slice 7: Book tickets
- **Structure:** `booking-rules.ts`: `calculateTotalInCents(priceInCents, tickets): number`.
  `BookingsService.book({ userId, eventId, tickets }): Promise<Booking>`.
- **Control flow:** in one `$transaction`:
  1. `event.updateMany({ where: { id, startsAt > now, seatsAvailable >= tickets }, data: { seatsAvailable: { decrement: tickets } } })`
  2. if `count === 0`: read the event to explain why (not found -> 404, started -> 409, not enough
     seats -> 409) and throw, which rolls back.
  3. read the price inside the same transaction and create the booking with `totalInCents`.

  Step 1 is a single `UPDATE ... WHERE seats_available >= n`; Postgres row locks serialise
  concurrent bookings on the same event, so there is no read-then-write gap.
- **Schema:** `Booking { id, userId, eventId, tickets, totalInCents, status @default(CONFIRMED), bookedAt, cancelledAt? }`,
  index on `(userId, bookedAt)`.
- **Tests:** unit spec for `booking-rules`; `test/bookings.e2e-spec.ts` with 30 parallel single
  ticket bookings against 10 seats: exactly 10 succeed, 20 get 409, seats end at 0.
- **Floor:** concurrency and data integrity.

## Slice 8: Admin adds seats
- **Structure:** `EventsService.addSeats(id, seats)` as `update({ data: { seatsAvailable: { increment } } })`.

## Slice 9: My bookings
- **Structure:** `BookingsService.findForUser(userId)` with the event included, `orderBy bookedAt desc`.

## Slice 10: Cancel a booking
- **Structure:** `booking-rules.ts`: nothing new needed beyond time checks in SQL.
  `BookingsService.cancel({ userId, bookingId })`.
- **Control flow:** in one `$transaction`:
  1. `booking.updateMany({ where: { id, userId, status: CONFIRMED, event: { startsAt > now } }, data: { status: CANCELLED, cancelledAt } })`
     Prisma cannot filter `updateMany` on a relation, so this step is a raw `UPDATE ... FROM events`
     returning the event id and tickets.
  2. no row -> read the booking to explain (missing or not yours -> 404, already cancelled -> 409,
     started -> 409).
  3. `event.update({ seatsAvailable: { increment: tickets } })`.

  Returning 404 for someone else's booking avoids revealing that it exists.
- **Tests:** two parallel cancels of one booking: one 200, one 409, seats restored once.

## Slices 11 to 15: Frontend
- **Structure:** `src/api/client.ts` (fetch wrapper adding the token and turning error bodies into
  `ApiError`), `src/auth/AuthContext.tsx`, pages `LoginPage`, `RegisterPage`, `EventsPage`,
  `MyBookingsPage`, `AdminEventsPage`, components `EventCard`, `BookingDialog`, `EventForm`.
- **Rules in one place:** `src/events/bookability.ts` exports `getBookingBlocker(event, now)`
  returning `'sold-out' | 'started' | null`, unit tested and used by `EventCard`.
- **Design:** `DESIGN.md` at the repo root. UI follows the antislop rules.
- **Tests:** component tests per page for the spec ACs, with `fetch` stubbed.

## End-of-spec review
- Security review of auth and guards (floored).
- Concurrency review of booking and cancellation (floored).
- Coverage report from `npm run test:cov -w backend`.

## Escalation log
- Slice 6: "delete is rejected when the event has confirmed bookings" moved to after slice 7, since the bookings table does not exist until then.
- Slice 10: the plan assumed Prisma could not filter `updateMany` on a relation. It can: the query log shows one `UPDATE bookings ... WHERE status = 'CONFIRMED' AND EXISTS (SELECT ... FROM events WHERE starts_at > $now)`. Used that instead of raw SQL.
- Scaling pass (after slice 15): added after measuring on 200k events, see `docs/scaling.md`. Trigram and category indexes; a per-process list cache that never caches seat counts; booking moved from Prisma `$transaction` + `updateMany` to one CTE statement because the hot-event benchmark showed the row lock held across three round trips; gzip; `GET /api/health`.
- Performance pass 2: `scripts/benchmark-hotspots.js` found paging re-running `count(*)` and bcryptjs blocking the event loop. Added a separate totals cache, a count capped at 1,000 (`isTotalCapped` in the API), scrypt hashing with bcrypt upgrade on login, and a login/register rate limit. The rate limit replaces the "Rate limiting" out-of-scope item.

## Slice 17: Featured events carousel
- **Design intent:** A cinema-marquee-like featured strip using the existing ticket identity, event data and category-based CSS compositions. No image assets and no new event domain.
- **Structure:** `FeaturedEventsCarousel`, `useReducedMotion`, `fetchEvents(filters, page, pageSize)`; reuse `BookButton`, `BookingDialog`, `Button` and the `['events', emptyFilters, 1, 5]` query.
- **Control flow:** first five upcoming events -> one visible slide -> rotate every 6 seconds only when motion is allowed and interaction is idle -> explicit previous/next/dot/pause controls -> existing booking dialog.
- **Tests:** component tests for controls, rotation/pause/reduced motion, booking hand-off, loading/empty/error states and no hard-coded events.

## Slice 18: Gemini booking assistant
- **Architecture:** `AssistantController -> AssistantService -> GeminiGateway` plus existing `EventsService` and `BookingsService`. The gateway is a justified port around an external network dependency. Controllers stay thin.
- **Endpoints:** `POST /api/assistant/messages { message, history }` returns `{ message, events?, bookingProposal? }`; `POST /api/assistant/bookings/confirm { eventId, tickets }` calls `BookingsService.book` using `@CurrentUser()`.
- **Tools:** `search_events` and side-effect-free `propose_booking`. Zod validates every model-generated argument. Ordinary chat has no booking-write tool.
- **Safety:** user identity comes only from JWT; price is never accepted from the model/client; final booking re-checks seats, start time and current price atomically; max 2,000 input characters, 12 history messages, 5 search results and 4 tool iterations.
- **Frontend:** protected `/assistant` route; transcript, starter prompts, composer and ticket-style `BookingProposal`; explicit Confirm/Cancel; invalidate `events` and `my-bookings` after success.
- **Tests:** fake gateway service tests and HTTP tests proving proposal has no side effect and confirm books exactly once; component tests proving no booking POST before confirmation and server 409s remain visible.
- **Configuration:** `GEMINI_API_KEY` and configurable `GEMINI_MODEL` on backend only; default production model `gemini-3.6-flash`.

## Slice 19: Public landing page
- **Routes:** `AppLayout` becomes public; `/` is `HomePage`; `/events`, `/bookings`, `/assistant` and `/admin/events` sit under one `RequireAuth` outlet.
- **Header:** search box (label "Search for events") that navigates to `/events?name=...`; Sign in link or user name and Log out; dark strip with Events, one link per category, then the signed-in links.
- **Events page:** reads `name` and `category` from the URL as its starting filters, so links can open it pre-filtered.
- **Home page:** signed out, a promo banner and category tiles with no API calls. Signed in, `FeaturedEventsCarousel`, a horizontal Recommended events row (first 10 upcoming) with "See all", and category tiles. Booking reuses `BookingDialog`.
- **Tests:** component tests for both home states, the category tile and header search hand-off, and the protected `/events` redirect. Existing tests that opened the events list at `/` move to `/events`.

## Slice 21: Assistant widget with booking status and cancellation
- **Identity:** `AssistantService.reply(userId, input)`. The controller passes `@CurrentUser().id`; the model never supplies a user id.
- **Tools:** `list_my_bookings` (no arguments, 10 most recent, from `BookingsService.findForUser`) and `propose_cancellation { bookingId }` (Zod-validated UUID, looked up only among the caller's bookings, rejected unless CONFIRMED and not started). Both are read-only. There is still no write tool.
- **Answer:** adds `bookings?` and `cancellationProposal? { booking }`.
- **Confirm:** the widget calls the existing `POST /api/bookings/:id/cancel`, which re-checks ownership, status and start time atomically.
- **Frontend:** the conversation logic moves into `useAssistantConversation`, shared by `AssistantPage` and a new `AssistantWidget` mounted in `AppLayout` for signed-in users. `CancellationProposalCard` mirrors `BookingProposalCard`. Invalidate `events` and `my-bookings` after either confirmation.
- **Tests:** service specs with a fake gateway for both tools and the error cases; an HTTP test proving bookings are scoped to the caller and a cancellation proposal changes nothing; component tests for the widget open/close, bookings list, and no cancel request before Confirm cancellation.
