# Test report

Generated 11 Dec 2026 21:54 IST on commit c885d95. Regenerate with the commands in the README.

## Backend: unit and integration (Vitest + Supertest + embedded PostgreSQL 18)

```
 RUN  v4.1.12 /home/satym/Documents/projects/incubyte/assignment/backend
      Coverage enabled with v8
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > creates a user and returns it without the password 1919ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > always creates a USER even when the request asks for ADMIN 993ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an email that is already registered 1490ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > treats emails that differ only in case as the same account 905ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an invalid email 35ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an empty name 17ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects a password shorter than 8 characters 15ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects a missing password 15ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > never stores the password in plain text 348ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > returns an access token and the user profile 579ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > accepts the email in any case 570ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > gives the same error for a wrong password and an unknown email 898ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > logs in an account with an old bcrypt hash and upgrades it to scrypt 1050ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject requests without a token 21ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject a token signed with another secret 21ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject an expired token 18ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > accept the token returned by login 651ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > lets an admin create an event 312ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > stores the event code in upper case 29ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > does not let a normal user create an event 46ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a code that is already used, ignoring case 49ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > creates exactly one event when two admins send the same code at once 56ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a missing name 24ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects an unknown category 22ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a negative price 26ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a price that is not a whole number 21ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects negative seats 25ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects seats that are not a whole number 21ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a start time in the past 25ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a start time that is not a date 24ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a code with spaces 21ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > lists upcoming events soonest first and hides events that already started 82ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > returns the requested page and the total count 45ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > stops counting at 1,000 and says the total is capped 583ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > rejects a page size above 50 22ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > finds events by part of the name, ignoring case 46ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by venue 45ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by category 41ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by a start date range 52ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by a price range 42ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > combines filters so every result matches all of them 48ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects an unknown category 37ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a min price above the max price 35ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a from date after the to date 34ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a date that is not a date 34ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > lets an admin update the event details 37ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > allows a partial update that keeps the event code 30ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > rejects a code that another event already uses 31ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > does not allow seats to be changed through an update 28ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > does not let a normal user update an event 23ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > returns not found for an unknown event 27ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > lets an admin delete an event with no bookings 46ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > rejects deleting an event that has confirmed bookings 38ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > deletes an event whose bookings were all cancelled 35ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > does not let a normal user delete an event 24ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > returns not found for an unknown event 26ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > serves a repeated list from cache, so rows written behind the API appear only after an admin change 65ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > always shows the current seats, even on a cached page 42ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > drops an event deleted elsewhere from a cached page 38ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > counts a search once and reuses that total on every page 42ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > shows an admin edit on the next request 43ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > lets an admin add seats to an event 30ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > reopens a sold-out event 29ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects zero seats 23ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects a fraction 24ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects a negative number 24ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects no seat count 21ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > does not let a normal user add seats 23ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > returns not found for an unknown event 20ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > produces a self-describing scrypt hash 265ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > salts every hash, so the same password never hashes the same way twice 517ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > accepts the right password and rejects a wrong one 709ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > still verifies bcrypt hashes stored before the switch 30ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > rejects a stored value it does not recognise instead of throwing 0ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > flags bcrypt hashes for upgrade and keeps current scrypt hashes 250ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > books tickets and reduces the seats available by that number 273ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > stores the booking against the user who made it 28ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > keeps the total at the price paid when the event price changes later 33ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects zero tickets and leaves seats unchanged 25ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a negative number and leaves seats unchanged 26ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a fraction and leaves seats unchanged 20ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a string and leaves seats unchanged 22ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects no ticket count and leaves seats unchanged 19ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects more tickets than seats available and leaves seats unchanged 34ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a booking for an event that has already started 29ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > returns not found for an unknown event 17ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > requires a logged-in user 22ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > never oversells when many users book the last seats at the same time 190ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > keeps seats and booked tickets in balance under concurrent multi-ticket bookings 76ms
 ✓ test/bookings.e2e-spec.ts > Bookings > GET /api/bookings/me > lists the user’s bookings newest first with the event details 47ms
 ✓ test/bookings.e2e-spec.ts > Bookings > GET /api/bookings/me > never includes another user’s bookings 33ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > cancels the booking and returns its tickets to the event 50ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > keeps the cancelled booking on record 42ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > does not let another user cancel the booking 31ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > does not let an admin cancel someone else’s booking 38ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling the same booking twice 40ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > returns the seats only once when two cancel requests arrive together 43ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling a booking for an event that has started 30ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > returns not found for an unknown booking 21ms
 ✓ test/rate-limit.e2e-spec.ts > Rate limiting on auth > refuses login attempts past the limit with 429 and a retry hint 973ms
 ✓ test/rate-limit.e2e-spec.ts > Rate limiting on auth > does not limit the rest of the API 31ms
 ✓ test/app.e2e-spec.ts > App > returns 404 for unknown routes under /api 167ms
 ✓ test/app.e2e-spec.ts > App > GET /api/health > answers without a token and confirms the database is reachable 19ms
 ✓ test/app.e2e-spec.ts > App > compression > gzips list responses for clients that accept it 183ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > requires login for assistant messages 215ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > prepares a proposal without changing seats or creating a booking 67ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > books only through the explicit confirmation endpoint 34ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > validates message size and confirmation input at the boundary 21ms
 ✓ test/assistant-rate-limit.e2e-spec.ts > Assistant rate limiting > limits costly Gemini messages and returns a retry time 68ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > executes a validated event search and returns the real events with the answer 16ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > prepares a booking proposal without creating a booking 2ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > returns invalid model arguments to the model as a tool error instead of executing them 3ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > refuses tool loops beyond the fixed iteration limit 3ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > confirms through the existing booking service using the authenticated user 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > loads a value once and serves it from memory until it expires 6ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > loads again once the entry has expired 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > shares one load between callers that ask at the same time 3ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > does not keep a failed load, so the next caller retries 3ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > drops the oldest entry when full 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > forgets everything on clear 0ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > never caches when the TTL is 0 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > allows a booking that fits the seats of an upcoming event 3ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event does not exist 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event starts right now 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event has already started, even if seats are left 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when more tickets are asked for than seats are left 0ms
 Test Files  11 passed (11)
      Tests  126 passed (126)
   Start at  21:54:59
   Duration  40.14s (transform 1.10s, setup 0ms, import 11.81s, tests 18.60s, environment 2ms)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   91.37 |    76.72 |    92.1 |   90.99 |
 src               |     100 |      100 |     100 |     100 |
  app.factory.ts   |     100 |      100 |     100 |     100 |
  app.module.ts    |       0 |        0 |       0 |       0 |
 src/assistant     |   73.33 |    46.15 |      70 |   71.42 |
  ...controller.ts |     100 |      100 |     100 |     100 |
  ...nt.gateway.ts |     100 |      100 |     100 |     100 |
  ...ant.module.ts |     100 |       50 |     100 |     100 | 16
  ...nt.schemas.ts |      75 |    33.33 |      50 |      75 | 31-32
  ...nt.service.ts |   91.83 |    74.07 |   91.66 |   90.69 | 33,71,95,127
  ...st-helpers.ts |     100 |      100 |     100 |     100 |
  ...tant.types.ts |       0 |        0 |       0 |       0 |
  ...ni.gateway.ts |      10 |        0 |       0 |      10 | 49-91
 src/auth          |   97.67 |    90.62 |     100 |   98.66 |
  admin.guard.ts   |     100 |      100 |     100 |     100 |
  ...controller.ts |     100 |      100 |     100 |     100 |
  auth.guard.ts    |     100 |      100 |     100 |     100 |
  auth.module.ts   |   83.33 |       50 |     100 |     100 | 12-26
  auth.schemas.ts  |     100 |      100 |     100 |     100 |
  auth.service.ts  |   94.44 |       90 |     100 |   93.75 | 38
  ....decorator.ts |     100 |      100 |     100 |     100 |
  ...ord-hasher.ts |     100 |      100 |     100 |     100 |
 src/bookings      |   97.61 |    95.45 |     100 |   97.14 |
  booking-rules.ts |     100 |      100 |     100 |     100 |
  ...ng.schemas.ts |     100 |      100 |     100 |     100 |
  ...controller.ts |     100 |      100 |     100 |     100 |
  ...ngs.module.ts |       0 |        0 |       0 |       0 |
  ...gs.service.ts |   96.66 |    93.75 |     100 |   96.15 | 118
 src/common        |     100 |    85.71 |     100 |     100 |
  prisma-errors.ts |     100 |      100 |     100 |     100 |
  ttl-cache.ts     |     100 |    84.61 |     100 |     100 | 37,50
  validation.ts    |     100 |       75 |     100 |     100 | 10
 src/events        |   97.61 |    93.33 |     100 |   98.71 |
  ...list-cache.ts |     100 |      100 |     100 |     100 |
  event.fields.ts  |     100 |      100 |     100 |     100 |
  event.schemas.ts |     100 |      100 |     100 |     100 |
  ...controller.ts |     100 |      100 |     100 |     100 |
  events.module.ts |       0 |        0 |       0 |       0 |
  ...ts.service.ts |   96.42 |     90.9 |     100 |      98 | 129
 src/health        |      80 |      100 |     100 |      80 |
  ...controller.ts |      80 |      100 |     100 |      80 | 16
 src/prisma        |     100 |      100 |     100 |     100 |
  prisma.module.ts |       0 |        0 |       0 |       0 |
  ...ma.service.ts |     100 |      100 |     100 |     100 |
-------------------|---------|----------|---------|---------|-------------------
```

## Frontend: component tests (Vitest + Testing Library)

```
 RUN  v4.1.12 /home/satym/Documents/projects/incubyte/assignment/frontend
      Coverage enabled with v8
 ✓ src/events/bookability.test.ts > getBookingBlocker > allows booking an upcoming event with seats left 14ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > blocks a sold-out event 3ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > blocks an event that starts now or earlier 2ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > reports started before sold out, since that is what stops the booking for good 4ms
 ✓ src/ui/Pagination.test.tsx > Pagination > disables Next on the last page of an exact total 544ms
 ✓ src/ui/Pagination.test.tsx > Pagination > keeps Next enabled past the counted pages when the server capped the total 66ms
 ✓ src/ui/Pagination.test.tsx > Pagination > shows the current page when it is beyond the counted pages 15ms
 ✓ src/auth/auth.test.tsx > Login > sends logged-out visitors to the login page 1075ms
 ✓ src/auth/auth.test.tsx > Login > shows field errors and sends nothing when the form is empty 313ms
 ✓ src/events/booking.test.tsx > Booking tickets > disables Book for a sold-out event and says why 1367ms
 ✓ src/admin/admin-events.test.tsx > Admin controls > are hidden from normal users 1328ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > is linked from the protected navigation and starts with useful prompts 1726ms
 ✓ src/events/booking.test.tsx > Booking tickets > disables Book for an event that has started and says why 442ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > shows data from the first five upcoming events and moves with explicit controls 1971ms
 ✓ src/events/events-page.test.tsx > Events page > lists upcoming events with their details 1811ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > is linked from the header 1712ms
 ✓ src/events/events-page.test.tsx > Events page > shows the event date and time 368ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > lists bookings with tickets, total and status 542ms
 ✓ src/admin/admin-events.test.tsx > Manage events > is linked from the header for admins and lists events with their codes 1195ms
 ✓ src/events/events-page.test.tsx > Events page > shows a loading message while events are fetched 222ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > rotates every six seconds and stops while paused 713ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > offers Cancel only on confirmed bookings for events that have not started 407ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > hands the featured event to the existing booking flow 225ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > sends bounded conversation history and displays the answer and real events 1098ms
 ✓ src/events/booking.test.tsx > Booking tickets > lets the user pick a ticket count and shows the total 1041ms
 ✓ src/auth/auth.test.tsx > Login > shows the server message when the credentials are wrong 1460ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > shows its own empty state 48ms
 ✓ src/admin/admin-events.test.tsx > Manage events > validates the new event form before sending 476ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > asks for confirmation, then cancels the booking 504ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > shows its own error and retries without hiding the rest of the page 226ms
 ✓ src/events/events-page.test.tsx > Events page > shows an error with a retry button when events cannot be loaded 959ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > starts paused when the user prefers reduced motion 194ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > keeps the booking when the user changes their mind 360ms
 ✓ src/events/booking.test.tsx > Booking tickets > does not allow more tickets than seats left 866ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > does not book a proposal until the user explicitly confirms it 1098ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > shows the server message when cancelling fails 420ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > has an empty state that points to the events 133ms
 ✓ src/auth/auth.test.tsx > Login > logs in and opens the events page 1299ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > shows an error when bookings cannot be loaded 105ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > discards a proposal without booking 543ms
 ✓ src/events/booking.test.tsx > Booking tickets > books the tickets, confirms it and refreshes seats left 813ms
 ✓ src/auth/auth.test.tsx > Register > checks the password length before sending 859ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > keeps the proposal and shows the backend reason when confirmation fails 558ms
 ✓ src/events/booking.test.tsx > Booking tickets > shows the server message when the booking is rejected 454ms
 ✓ src/events/events-page.test.tsx > Events page > sends the chosen filters to the search API 1864ms
 ✓ src/events/booking.test.tsx > Booking tickets > closes the dialog with Escape 383ms
 ✓ src/admin/admin-events.test.tsx > Manage events > creates an event 2487ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > shows an assistant error without losing the typed conversation 489ms
 ✓ src/events/events-page.test.tsx > Events page > clears the filters 482ms
 ✓ src/auth/auth.test.tsx > Register > shows the server message when the email is taken 803ms
 ✓ src/events/events-page.test.tsx > Events page > pages through results 354ms
 ✓ src/admin/admin-events.test.tsx > Manage events > shows the server error when the code is taken 821ms
 ✓ src/auth/auth.test.tsx > Register > creates the account, logs in and opens the events page 527ms
 ✓ src/auth/auth.test.tsx > Session > logs the user out 143ms
 ✓ src/auth/auth.test.tsx > Session > sends the user back to login when the API says the session expired 74ms
 ✓ src/admin/admin-events.test.tsx > Manage events > edits an event without sending seats 421ms
 ✓ src/admin/admin-events.test.tsx > Manage events > adds seats to an event 239ms
 ✓ src/admin/admin-events.test.tsx > Manage events > deletes an event after confirmation 160ms
 ✓ src/admin/admin-events.test.tsx > Manage events > explains when an event cannot be deleted 179ms
 Test Files  9 passed (9)
      Tests  59 passed (59)
   Start at  21:55:42
   Duration  16.51s (transform 5.96s, setup 8.13s, import 13.10s, tests 39.19s, environment 42.91s)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |    93.3 |    90.74 |   92.45 |   94.74 |
 src               |     100 |      100 |     100 |     100 |
  App.tsx          |     100 |      100 |     100 |     100 |
  AppProviders.tsx |     100 |      100 |     100 |     100 |
 src/admin         |      94 |     94.2 |   89.79 |   94.31 |
  ...atsDialog.tsx |     100 |     87.5 |     100 |     100 | 42
  ...entDialog.tsx |     100 |      100 |     100 |     100 |
  ...ormDialog.tsx |     100 |      100 |     100 |     100 |
  ...ventsPage.tsx |   77.27 |    90.47 |   70.58 |   77.27 | 50,70-78
  api.ts           |     100 |      100 |     100 |     100 |
  event-form.ts    |   96.29 |       95 |     100 |     100 | 47
 src/api           |   88.57 |    95.45 |      75 |   89.65 |
  client.ts        |   91.66 |       95 |      60 |   94.73 | 40
  session.ts       |      80 |      100 |     100 |   77.77 | 17-18
  types.ts         |     100 |      100 |     100 |     100 |
 src/assistant     |   93.18 |       90 |   90.47 |     100 |
  ...stantPage.tsx |   91.17 |    95.83 |   86.66 |     100 | 42
  ...posalCard.tsx |     100 |    66.66 |     100 |     100 | 25,48
  api.ts           |     100 |      100 |     100 |     100 |
 src/auth          |    96.9 |     92.1 |     100 |     100 |
  AuthCard.tsx     |     100 |      100 |     100 |     100 |
  AuthContext.tsx  |   96.55 |       75 |     100 |     100 | 73
  LoginPage.tsx    |     100 |      100 |     100 |     100 |
  RegisterPage.tsx |     100 |      100 |     100 |     100 |
  RequireAuth.tsx  |     100 |      100 |     100 |     100 |
  validation.ts    |    87.5 |    83.33 |     100 |     100 | 10,21
 src/bookings      |      96 |    93.54 |   92.85 |      96 |
  ...ingTicket.tsx |     100 |      100 |     100 |     100 |
  ...kingsPage.tsx |   94.11 |    89.47 |      90 |   94.11 | 31
  api.ts           |     100 |      100 |     100 |     100 |
 src/events        |   95.33 |     92.3 |   93.75 |   96.09 |
  BookButton.tsx   |     100 |      100 |     100 |     100 |
  ...ingDialog.tsx |   95.23 |       85 |     100 |     100 | 29,74,76
  EventCard.tsx    |     100 |      100 |     100 |     100 |
  ...ltersForm.tsx |   94.44 |       50 |    92.3 |   94.11 | 48
  EventsPage.tsx   |   92.59 |    92.85 |    90.9 |    92.3 | 44-45
  ...sCarousel.tsx |   93.75 |    95.83 |    91.3 |   94.87 | 79,102
  api.ts           |     100 |      100 |     100 |     100 |
  bookability.ts   |     100 |      100 |     100 |     100 |
  filters.ts       |     100 |      100 |     100 |     100 |
 src/layout        |     100 |      100 |     100 |     100 |
  AppLayout.tsx    |     100 |      100 |     100 |     100 |
 src/lib           |   95.45 |     87.5 |    90.9 |     100 |
  errors.ts        |     100 |       50 |     100 |     100 | 2
  format.ts        |     100 |      100 |     100 |     100 |
  ...ucedMotion.ts |    92.3 |      100 |      80 |     100 |
 src/ui            |   76.19 |    77.27 |   93.33 |   74.35 |
  Alert.tsx        |     100 |      100 |     100 |     100 |
  Brand.tsx        |     100 |      100 |     100 |     100 |
  Button.tsx       |     100 |      100 |     100 |     100 |
  Dialog.tsx       |    62.5 |    28.57 |     100 |   59.09 | 29-37
  Pagination.tsx   |   83.33 |      100 |   66.66 |      80 | 17
  QueryStates.tsx  |     100 |      100 |     100 |     100 |
  TextField.tsx    |     100 |      100 |     100 |     100 |
-------------------|---------|----------|---------|---------|-------------------
```

## End to end (Playwright, real API and database)

```

Running 3 tests using 1 worker

  ✓  1 [chromium] › booking-journey.spec.ts:27:1 › admin lists an event, a customer books and cancels it (5.1s)
  ✓  2 [chromium] › booking-journey.spec.ts:112:1 › the events page works on a phone-sized screen (1.8s)
  ✓  3 [chromium] › booking-journey.spec.ts:130:1 › featured marquee and assistant are keyboard-accessible destinations (1.8s)

  3 passed (9.7s)
```
