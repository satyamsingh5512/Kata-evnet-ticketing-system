# Test report

Generated 13 Dec 2026 21:49 IST on commit f5773cf (plus the two test-isolation fixes committed with this report).
Regenerate with the commands in the README.

| Suite | Tests | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: |
| Backend (unit + integration, embedded PostgreSQL 18) | 134 passed | 92.26% | 80.89% | 92.43% | 91.84% |
| Frontend (component tests) | 95 passed | 88.43% | 83.35% | 89.49% | 90.23% |
| End to end (Playwright, real API and database) | 3 passed | | | | |

Total: 232 tests passing.

## Backend: unit and integration (Vitest + Supertest + embedded PostgreSQL 18)

```
 ✓ test/assistant-rate-limit.e2e-spec.ts > Assistant rate limiting > limits costly Gemini messages and returns a retry time 65ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > creates a user and returns it without the password 505ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > always creates a USER even when the request asks for ADMIN 292ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an email that is already registered 575ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > treats emails that differ only in case as the same account 591ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an invalid email 25ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an empty name 14ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects a password shorter than 8 characters 14ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects a missing password 14ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > never stores the password in plain text 315ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > returns an access token and the user profile 543ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > accepts the email in any case 562ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > gives the same error for a wrong password and an unknown email 808ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > logs in an account with an old bcrypt hash and upgrades it to scrypt 850ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject requests without a token 15ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject a token signed with another secret 14ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject an expired token 13ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > accept the token returned by login 576ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > lets an admin create an event 243ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > stores the event code in upper case 30ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > does not let a normal user create an event 40ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a code that is already used, ignoring case 46ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > creates exactly one event when two admins send the same code at once 58ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a missing name 25ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects an unknown category 25ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a negative price 23ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a price that is not a whole number 24ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects negative seats 23ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects seats that are not a whole number 22ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a start time in the past 21ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a start time that is not a date 17ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a code with spaces 17ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > lists upcoming events soonest first and hides events that already started 63ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > returns the requested page and the total count 48ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > stops counting at 1,000 and says the total is capped 465ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > rejects a page size above 50 18ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > finds events by part of the name, ignoring case 43ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by venue 40ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by category 41ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by a start date range 41ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by a price range 40ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > combines filters so every result matches all of them 41ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects an unknown category 34ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a min price above the max price 35ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a from date after the to date 36ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a date that is not a date 45ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > lets an admin update the event details 43ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > allows a partial update that keeps the event code 41ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > rejects a code that another event already uses 37ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > does not allow seats to be changed through an update 35ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > does not let a normal user update an event 30ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > returns not found for an unknown event 45ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > lets an admin delete an event with no bookings 63ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > rejects deleting an event that has confirmed bookings 48ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > deletes an event whose bookings were all cancelled 50ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > does not let a normal user delete an event 26ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > returns not found for an unknown event 24ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > serves a repeated list from cache, so rows written behind the API appear only after an admin change 78ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > always shows the current seats, even on a cached page 61ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > drops an event deleted elsewhere from a cached page 65ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > counts a search once and reuses that total on every page 58ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > shows an admin edit on the next request 57ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > lets an admin add seats to an event 38ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > reopens a sold-out event 36ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects zero seats 35ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects a fraction 34ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects a negative number 33ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects no seat count 33ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > does not let a normal user add seats 30ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > returns not found for an unknown event 30ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > produces a self-describing scrypt hash 307ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > salts every hash, so the same password never hashes the same way twice 569ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > accepts the right password and rejects a wrong one 802ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > still verifies bcrypt hashes stored before the switch 36ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > rejects a stored value it does not recognise instead of throwing 0ms
 ✓ src/auth/password-hasher.spec.ts > password hasher > flags bcrypt hashes for upgrade and keeps current scrypt hashes 265ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > books tickets and reduces the seats available by that number 265ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > stores the booking against the user who made it 25ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > keeps the total at the price paid when the event price changes later 39ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects zero tickets and leaves seats unchanged 27ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a negative number and leaves seats unchanged 27ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a fraction and leaves seats unchanged 24ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a string and leaves seats unchanged 24ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects no ticket count and leaves seats unchanged 23ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects more tickets than seats available and leaves seats unchanged 39ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a booking for an event that has already started 28ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > returns not found for an unknown event 22ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > requires a logged-in user 22ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > never oversells when many users book the last seats at the same time 173ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > keeps seats and booked tickets in balance under concurrent multi-ticket bookings 69ms
 ✓ test/bookings.e2e-spec.ts > Bookings > GET /api/bookings/me > lists the user’s bookings newest first with the event details 40ms
 ✓ test/bookings.e2e-spec.ts > Bookings > GET /api/bookings/me > never includes another user’s bookings 30ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > cancels the booking and returns its tickets to the event 43ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > keeps the cancelled booking on record 29ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > does not let another user cancel the booking 30ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > does not let an admin cancel someone else’s booking 28ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling the same booking twice 35ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > returns the seats only once when two cancel requests arrive together 35ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling a booking for an event that has started 28ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > returns not found for an unknown booking 18ms
 ✓ test/rate-limit.e2e-spec.ts > Rate limiting on auth > refuses login attempts past the limit with 429 and a retry hint 1053ms
 ✓ test/rate-limit.e2e-spec.ts > Rate limiting on auth > does not limit the rest of the API 32ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > requires login for assistant messages 208ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > prepares a proposal without changing seats or creating a booking 66ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > books only through the explicit confirmation endpoint 34ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > shows only the caller bookings and proposes a cancellation without cancelling 63ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > will not propose cancelling another customer booking 38ms
 ✓ test/assistant.e2e-spec.ts > Booking assistant API > validates message size and confirmation input at the boundary 25ms
 ✓ test/app.e2e-spec.ts > App > returns 404 for unknown routes under /api 158ms
 ✓ test/app.e2e-spec.ts > App > GET /api/health > answers without a token and confirms the database is reachable 17ms
 ✓ test/app.e2e-spec.ts > App > compression > gzips list responses for clients that accept it 227ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService booking status and cancellation tools > lists only the signed-in user bookings and returns them with the answer 10ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService booking status and cancellation tools > ignores any user id the model tries to pass when listing bookings 3ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService booking status and cancellation tools > prepares a cancellation proposal for an own confirmed booking without cancelling it 2ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService booking status and cancellation tools > returns an unknown booking to the model as a tool error instead of a proposal 1ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService booking status and cancellation tools > returns an already cancelled booking to the model as a tool error instead of a proposal 1ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService booking status and cancellation tools > returns a booking for an event that has started to the model as a tool error instead of a proposal 0ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > executes a validated event search and returns the real events with the answer 5ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > prepares a booking proposal without creating a booking 1ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > returns invalid model arguments to the model as a tool error instead of executing them 1ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > refuses tool loops beyond the fixed iteration limit 2ms
 ✓ src/assistant/assistant.service.spec.ts > AssistantService > confirms through the existing booking service using the authenticated user 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > loads a value once and serves it from memory until it expires 6ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > loads again once the entry has expired 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > shares one load between callers that ask at the same time 2ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > does not keep a failed load, so the next caller retries 4ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > drops the oldest entry when full 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > forgets everything on clear 0ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > never caches when the TTL is 0 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > allows a booking that fits the seats of an upcoming event 4ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event does not exist 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event starts right now 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event has already started, even if seats are left 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when more tickets are asked for than seats are left 0ms

 Test Files  11 passed (11)
      Tests  134 passed (134)
   Duration  31.50s (transform 560ms, setup 0ms, import 8.55s, tests 14.74s, environment 2ms)
```

Coverage summary:

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   92.26 |    80.89 |   92.43 |   91.84 |
-------------------|---------|----------|---------|---------|-------------------
```

## Frontend: component tests (Vitest + Testing Library)

```
 ✓ src/ui/Pagination.test.tsx > Pagination > disables Next on the last page of an exact total 310ms
 ✓ src/ui/Pagination.test.tsx > Pagination > keeps Next enabled past the counted pages when the server capped the total 19ms
 ✓ src/ui/Pagination.test.tsx > Pagination > shows the current page when it is beyond the counted pages 5ms
 ✓ src/auth/auth.test.tsx > Login > sends logged-out visitors to the login page 595ms
 ✓ src/auth/auth.test.tsx > Login > shows field errors and sends nothing when the form is empty 255ms
 ✓ src/events/booking.test.tsx > Booking tickets > disables Book for a sold-out event and says why 972ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > shows data from the first five upcoming events and moves with explicit controls 1096ms
 ✓ src/events/events-page.test.tsx > Events page > lists upcoming events with their details 1008ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > is linked from the header 1241ms
 ✓ src/events/events-page.test.tsx > Events page > shows the event date and time 364ms
 ✓ src/events/booking.test.tsx > Booking tickets > disables Book for an event that has started and says why 382ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > rotates every six seconds and stops while paused 378ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > lists bookings with tickets, total and status 275ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > hands the featured event to the existing booking flow 221ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > shows its own empty state 31ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > is linked from the protected navigation and starts with useful prompts 1690ms
 ✓ src/auth/auth.test.tsx > Login > shows the server message when the credentials are wrong 865ms
 ✓ src/events/events-page.test.tsx > Events page > shows a loading message while events are fetched 231ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > offers Cancel only on confirmed bookings for events that have not started 282ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > shows its own error and retries without hiding the rest of the page 161ms
 ✓ src/events/booking.test.tsx > Booking tickets > lets the user pick a ticket count and shows the total 548ms
 ✓ src/events/featured-events-carousel.test.tsx > Featured events carousel > starts paused when the user prefers reduced motion 129ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > asks for confirmation, then cancels the booking 353ms
 ✓ src/assistant/assistant-widget.test.tsx > Assistant widget > is not offered to signed-out visitors 2193ms
 ✓ src/events/events-page.test.tsx > Events page > shows an error with a retry button when events cannot be loaded 508ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > sends bounded conversation history and displays the answer and real events 647ms
 ✓ src/assistant/assistant-widget.test.tsx > Assistant widget > is not shown on the full assistant page 186ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > keeps the booking when the user changes their mind 435ms
 ✓ src/events/booking.test.tsx > Booking tickets > does not allow more tickets than seats left 645ms
 ✓ src/home/home-page.test.tsx > Landing page > welcomes signed-out visitors without asking the API for events 2487ms
 ✓ src/auth/auth.test.tsx > Login > logs in and opens the home page with their events 1238ms
 ✓ src/admin/admin-events.test.tsx > Admin controls > are hidden from normal users 2585ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > shows the server message when cancelling fails 393ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > does not book a proposal until the user explicitly confirms it 732ms
 ✓ src/home/home-page.test.tsx > Landing page > shows signed-in users a row of real, bookable recommended events 632ms
 ✓ src/events/booking.test.tsx > Booking tickets > books the tickets, confirms it and refreshes seats left 689ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > discards a proposal without booking 445ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > has an empty state that points to the events 621ms
 ✓ src/assistant/assistant-widget.test.tsx > Assistant widget > opens from the corner button, closes with Escape and keeps the conversation 1071ms
 ✓ src/auth/auth.test.tsx > Register > checks the password length before sending 720ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > shows an error when bookings cannot be loaded 124ms
 ✓ src/events/booking.test.tsx > Booking tickets > shows the server message when the booking is rejected 468ms
 ✓ src/events/events-page.test.tsx > Events page > sends the chosen filters to the search API 1600ms
 ✓ src/admin/admin-events.test.tsx > Manage events > is linked from the header for admins and lists events with their codes 1189ms
 ✓ src/home/home-page.test.tsx > Landing page > scrolls the recommended row with its arrow buttons 764ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > keeps the proposal and shows the backend reason when confirmation fails 511ms
 ✓ src/events/booking.test.tsx > Booking tickets > closes the dialog with Escape 362ms
 ✓ src/events/events-page.test.tsx > Events page > clears the filters 503ms
 ✓ src/assistant/assistant-widget.test.tsx > Assistant widget > shows the bookings from an answer with their status 828ms
 ✓ src/admin/admin-events.test.tsx > Manage events > validates the new event form before sending 502ms
 ✓ src/auth/auth.test.tsx > Register > shows the server message when the email is taken 725ms
 ✓ src/assistant/assistant-page.test.tsx > Booking assistant page > shows an assistant error without losing the typed conversation 439ms
 ✓ src/events/events-page.test.tsx > Events page > pages through results 490ms
 ✓ src/home/home-page.test.tsx > Landing page > opens the events list filtered to a category from a live events card 885ms
 ✓ src/assistant/assistant-widget.test.tsx > Assistant widget > cancels a booking only after Confirm cancellation is pressed 691ms
 ✓ src/discover/catalog.test.ts > Discovery catalog > has at least 10 movies and 8 events in every row for every city 16ms
 ✓ src/discover/catalog.test.ts > Discovery catalog > filters city-only titles to their city 5ms
 ✓ src/discover/catalog.test.ts > Discovery catalog > suggests movies and events for the chosen city once two letters are typed 5ms
 ✓ src/discover/catalog.test.ts > Discovery catalog > formats votes and prices the way the cards print them 28ms
 ✓ src/assistant/assistant-widget.test.tsx > Assistant widget > keeps the cancellation proposal and shows the reason when the API refuses 335ms
 ✓ src/auth/auth.test.tsx > Register > creates the account, logs in and opens the home page 933ms
 ✓ src/home/home-page.test.tsx > Landing page > opens the events list filtered by name from the header search 594ms
 ✓ src/home/home-page.test.tsx > Landing page > still sends signed-out visitors from the events list to the login page 76ms
 ✓ src/auth/auth.test.tsx > Session > logs the user out 231ms
 ✓ src/auth/auth.test.tsx > Session > sends the user back to login when the API says the session expired 120ms
 ✓ src/assistant/assistant-widget.test.tsx > Assistant widget > books from a proposal in the widget after Confirm booking 377ms
 ✓ src/admin/admin-events.test.tsx > Manage events > creates an event 1360ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > allows booking an upcoming event with seats left 7ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > blocks a sold-out event 1ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > blocks an event that starts now or earlier 1ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > reports started before sold out, since that is what stops the booking for good 0ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > shows skeletons first, then every section for the default city 2682ms
 ✓ src/admin/admin-events.test.tsx > Manage events > shows the server error when the code is taken 593ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > prints rating, votes and genre on movie cards and price from on event cards 447ms
 ✓ src/admin/admin-events.test.tsx > Manage events > edits an event without sending seats 283ms
 ✓ src/admin/admin-events.test.tsx > Manage events > adds seats to an event 207ms
 ✓ src/admin/admin-events.test.tsx > Manage events > deletes an event after confirmation 161ms
 ✓ src/admin/admin-events.test.tsx > Manage events > explains when an event cannot be deleted 185ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > switches city from the navbar popup, filters the rows and remembers the choice 1171ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > closes the city popup with Escape 159ms
 ✓ src/discover/pages.test.tsx > No dead pages > every internal link from the home page and the pages it leads to opens a real page 7980ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > suggests titles while typing and searches the events list for the chosen one 326ms
 ✓ src/discover/pages.test.tsx > No dead pages > sends social icons to real external sites in a new tab 103ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > scrolls a card row with its arrow buttons 190ms
 ✓ src/discover/pages.test.tsx > No dead pages > shows a real 404 page instead of silently redirecting 121ms
 ✓ src/discover/pages.test.tsx > No dead pages > shows the 404 page for a movie, experience or activity that does not exist 120ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > opens the mobile menu from the hamburger and offers a bottom tab bar 404ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > shows a dark footer with city-aware links 88ms
 ✓ src/discover/pages.test.tsx > Discovery detail pages > opens a movie from its card with synopsis, running time and similar movies 391ms
 ✓ src/discover/discover-page.test.tsx > Discovery landing page > lists every movie for the city on the movies page 142ms
 ✓ src/discover/discover-page.test.tsx > Hero carousel > moves with arrows and dots, plays on its own and can be paused 131ms
 ✓ src/discover/pages.test.tsx > Discovery detail pages > opens a themed event and links its Book tickets button to the real events search 332ms
 ✓ src/discover/pages.test.tsx > Discovery detail pages > opens an activity tile with places and prices 220ms
 ✓ src/discover/pages.test.tsx > Discovery detail pages > lists offers with their codes 47ms
 ✓ src/discover/pages.test.tsx > Discovery detail pages > lists premieres on the stream page 133ms

 Test Files  14 passed (14)
      Tests  95 passed (95)
   Duration  14.01s (transform 5.55s, setup 5.65s, import 10.80s, tests 58.59s, environment 28.40s)
```

Coverage summary:

```
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
-------------------|---------|----------|---------|---------|-------------------
All files          |   88.43 |    83.35 |   89.49 |   90.23 |
-------------------|---------|----------|---------|---------|-------------------
```

## End to end (Playwright, real API and database)

```
  ✓  1 [chromium] › booking-journey.spec.ts:27:1 › admin lists an event, a customer books and cancels it (7.2s)
  ✓  2 [chromium] › booking-journey.spec.ts:115:1 › the events page works on a phone-sized screen (2.9s)
  ✓  3 [chromium] › booking-journey.spec.ts:136:1 › featured marquee and assistant are keyboard-accessible destinations (2.9s)
  3 passed (14.1s)
```
