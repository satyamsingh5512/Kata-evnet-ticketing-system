# Test report

Generated 10 Dec 2026 22:50 IST on commit 48fdc0e. Regenerate with the commands in the README.

## Backend: unit and integration (Vitest + Supertest + embedded PostgreSQL 18)

```
 RUN  v4.1.12 /home/satym/Documents/projects/incubyte/assignment/backend
      Coverage enabled with v8
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > creates a user and returns it without the password 249ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > always creates a USER even when the request asks for ADMIN 101ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an email that is already registered 189ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > treats emails that differ only in case as the same account 185ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an invalid email 17ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects an empty name 9ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects a password shorter than 8 characters 8ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > rejects a missing password 7ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/register > never stores the password in plain text 98ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > returns an access token and the user profile 183ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > accepts the email in any case 194ms
 ✓ test/auth.e2e-spec.ts > Auth > POST /api/auth/login > gives the same error for a wrong password and an unknown email 284ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject requests without a token 11ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject a token signed with another secret 8ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > reject an expired token 8ms
 ✓ test/auth.e2e-spec.ts > Auth > protected endpoints > accept the token returned by login 216ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > lets an admin create an event 159ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > stores the event code in upper case 16ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > does not let a normal user create an event 19ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a code that is already used, ignoring case 25ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > creates exactly one event when two admins send the same code at once 33ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a missing name 13ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects an unknown category 16ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a negative price 12ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a price that is not a whole number 15ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects negative seats 12ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects seats that are not a whole number 10ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a start time in the past 12ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a start time that is not a date 12ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events > rejects a code with spaces 12ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > lists upcoming events soonest first and hides events that already started 41ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > returns the requested page and the total count 28ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events > rejects a page size above 50 16ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > finds events by part of the name, ignoring case 23ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by venue 24ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by category 23ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by a start date range 25ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > filters by a price range 24ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > combines filters so every result matches all of them 25ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects an unknown category 23ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a min price above the max price 23ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a from date after the to date 18ms
 ✓ test/events.e2e-spec.ts > Events > GET /api/events/search > rejects a date that is not a date 22ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > lets an admin update the event details 23ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > allows a partial update that keeps the event code 19ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > rejects a code that another event already uses 19ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > does not allow seats to be changed through an update 24ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > does not let a normal user update an event 20ms
 ✓ test/events.e2e-spec.ts > Events > PUT /api/events/:id > returns not found for an unknown event 19ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > lets an admin delete an event with no bookings 25ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > rejects deleting an event that has confirmed bookings 24ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > deletes an event whose bookings were all cancelled 20ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > does not let a normal user delete an event 13ms
 ✓ test/events.e2e-spec.ts > Events > DELETE /api/events/:id > returns not found for an unknown event 11ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > serves a repeated list from cache, so rows written behind the API appear only after an admin change 31ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > always shows the current seats, even on a cached page 29ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > drops an event deleted elsewhere from a cached page 29ms
 ✓ test/events.e2e-spec.ts > Events > event list caching > shows an admin edit on the next request 27ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > lets an admin add seats to an event 16ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > reopens a sold-out event 16ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects zero seats 17ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects a fraction 17ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects a negative number 14ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > rejects no seat count 16ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > does not let a normal user add seats 14ms
 ✓ test/events.e2e-spec.ts > Events > POST /api/events/:id/add-seats > returns not found for an unknown event 13ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > books tickets and reduces the seats available by that number 173ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > stores the booking against the user who made it 17ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > keeps the total at the price paid when the event price changes later 21ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects zero tickets and leaves seats unchanged 13ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a negative number and leaves seats unchanged 15ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a fraction and leaves seats unchanged 13ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a string and leaves seats unchanged 13ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects no ticket count and leaves seats unchanged 16ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects more tickets than seats available and leaves seats unchanged 20ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > rejects a booking for an event that has already started 21ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > returns not found for an unknown event 11ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > requires a logged-in user 12ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > never oversells when many users book the last seats at the same time 189ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/events/:id/book > keeps seats and booked tickets in balance under concurrent multi-ticket bookings 50ms
 ✓ test/bookings.e2e-spec.ts > Bookings > GET /api/bookings/me > lists the user’s bookings newest first with the event details 30ms
 ✓ test/bookings.e2e-spec.ts > Bookings > GET /api/bookings/me > never includes another user’s bookings 28ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > cancels the booking and returns its tickets to the event 35ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > keeps the cancelled booking on record 20ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > does not let another user cancel the booking 28ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > does not let an admin cancel someone else’s booking 26ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling the same booking twice 32ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > returns the seats only once when two cancel requests arrive together 25ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > rejects cancelling a booking for an event that has started 18ms
 ✓ test/bookings.e2e-spec.ts > Bookings > POST /api/bookings/:id/cancel > returns not found for an unknown booking 18ms
 ✓ test/app.e2e-spec.ts > App > returns 404 for unknown routes under /api 170ms
 ✓ test/app.e2e-spec.ts > App > GET /api/health > answers without a token and confirms the database is reachable 17ms
 ✓ test/app.e2e-spec.ts > App > compression > gzips list responses for clients that accept it 179ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > loads a value once and serves it from memory until it expires 5ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > loads again once the entry has expired 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > shares one load between callers that ask at the same time 2ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > does not keep a failed load, so the next caller retries 4ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > drops the oldest entry when full 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > forgets everything on clear 1ms
 ✓ src/common/ttl-cache.spec.ts > TtlCache > never caches when the TTL is 0 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > allows a booking that fits the seats of an upcoming event 3ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event does not exist 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event starts right now 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when the event has already started, even if seats are left 0ms
 ✓ src/bookings/booking-rules.spec.ts > findBookingBlocker > blocks when more tickets are asked for than seats are left 0ms
 Test Files  6 passed (6)
      Tests  105 passed (105)
   Start at  22:50:50
   Duration  11.05s (transform 194ms, setup 0ms, import 2.48s, tests 4.52s, environment 1ms)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   97.73 |    92.47 |     100 |   97.91 |                   
 src               |     100 |      100 |     100 |     100 |                   
  app.factory.ts   |     100 |      100 |     100 |     100 |                   
  app.module.ts    |       0 |        0 |       0 |       0 |                   
 src/auth          |   96.66 |     90.9 |     100 |   98.03 |                   
  admin.guard.ts   |     100 |      100 |     100 |     100 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  auth.guard.ts    |     100 |      100 |     100 |     100 |                   
  auth.module.ts   |      80 |       50 |     100 |     100 | 11                
  auth.schemas.ts  |     100 |      100 |     100 |     100 |                   
  auth.service.ts  |   94.11 |     87.5 |     100 |   93.33 | 40                
  ....decorator.ts |     100 |      100 |     100 |     100 |                   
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
 src/events        |   98.63 |    96.15 |     100 |    98.5 |                   
  ...list-cache.ts |     100 |      100 |     100 |     100 |                   
  event.fields.ts  |     100 |      100 |     100 |     100 |                   
  event.schemas.ts |     100 |      100 |     100 |     100 |                   
  ...controller.ts |     100 |      100 |     100 |     100 |                   
  events.module.ts |       0 |        0 |       0 |       0 |                   
  ...ts.service.ts |   97.95 |    94.44 |     100 |   97.67 | 109               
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
 ✓ src/events/bookability.test.ts > getBookingBlocker > blocks a sold-out event 2ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > blocks an event that starts now or earlier 1ms
 ✓ src/events/bookability.test.ts > getBookingBlocker > reports started before sold out, since that is what stops the booking for good 1ms
 ✓ src/auth/auth.test.tsx > Login > sends logged-out visitors to the login page 449ms
 ✓ src/events/booking.test.tsx > Booking tickets > disables Book for a sold-out event and says why 670ms
 ✓ src/auth/auth.test.tsx > Login > shows field errors and sends nothing when the form is empty 232ms
 ✓ src/events/events-page.test.tsx > Events page > lists upcoming events with their details 745ms
 ✓ src/events/booking.test.tsx > Booking tickets > disables Book for an event that has started and says why 121ms
 ✓ src/admin/admin-events.test.tsx > Admin controls > are hidden from normal users 769ms
 ✓ src/events/events-page.test.tsx > Events page > shows the event date and time 153ms
 ✓ src/events/events-page.test.tsx > Events page > shows a loading message while events are fetched 69ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > is linked from the header 900ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > lists bookings with tickets, total and status 206ms
 ✓ src/admin/admin-events.test.tsx > Manage events > is linked from the header for admins and lists events with their codes 553ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > offers Cancel only on confirmed bookings for events that have not started 251ms
 ✓ src/auth/auth.test.tsx > Login > shows the server message when the credentials are wrong 675ms
 ✓ src/events/events-page.test.tsx > Events page > shows an error with a retry button when events cannot be loaded 375ms
 ✓ src/events/booking.test.tsx > Booking tickets > lets the user pick a ticket count and shows the total 558ms
 ✓ src/admin/admin-events.test.tsx > Manage events > validates the new event form before sending 344ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > asks for confirmation, then cancels the booking 345ms
 ✓ src/events/booking.test.tsx > Booking tickets > does not allow more tickets than seats left 442ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > keeps the booking when the user changes their mind 234ms
 ✓ src/auth/auth.test.tsx > Login > logs in and opens the events page 634ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > shows the server message when cancelling fails 234ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > has an empty state that points to the events 86ms
 ✓ src/events/booking.test.tsx > Booking tickets > books the tickets, confirms it and refreshes seats left 453ms
 ✓ src/bookings/my-bookings.test.tsx > My bookings > shows an error when bookings cannot be loaded 59ms
 ✓ src/events/events-page.test.tsx > Events page > sends the chosen filters to the search API 1113ms
 ✓ src/events/booking.test.tsx > Booking tickets > shows the server message when the booking is rejected 286ms
 ✓ src/auth/auth.test.tsx > Register > checks the password length before sending 547ms
 ✓ src/events/booking.test.tsx > Booking tickets > closes the dialog with Escape 179ms
 ✓ src/events/events-page.test.tsx > Events page > clears the filters 286ms
 ✓ src/events/events-page.test.tsx > Events page > pages through results 227ms
 ✓ src/admin/admin-events.test.tsx > Manage events > creates an event 1332ms
 ✓ src/auth/auth.test.tsx > Register > shows the server message when the email is taken 539ms
 ✓ src/auth/auth.test.tsx > Register > creates the account, logs in and opens the events page 366ms
 ✓ src/auth/auth.test.tsx > Session > logs the user out 92ms
 ✓ src/admin/admin-events.test.tsx > Manage events > shows the server error when the code is taken 523ms
 ✓ src/auth/auth.test.tsx > Session > sends the user back to login when the API says the session expired 54ms
 ✓ src/admin/admin-events.test.tsx > Manage events > edits an event without sending seats 313ms
 ✓ src/admin/admin-events.test.tsx > Manage events > adds seats to an event 191ms
 ✓ src/admin/admin-events.test.tsx > Manage events > deletes an event after confirmation 113ms
 ✓ src/admin/admin-events.test.tsx > Manage events > explains when an event cannot be deleted 122ms
 Test Files  6 passed (6)
      Tests  44 passed (44)
   Start at  22:51:04
   Duration  9.61s (transform 2.54s, setup 3.75s, import 4.70s, tests 15.93s, environment 17.57s)
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |    93.7 |    90.51 |   93.82 |   94.52 |                   
 src               |     100 |      100 |     100 |     100 |                   
  App.tsx          |     100 |      100 |     100 |     100 |                   
  AppProviders.tsx |     100 |      100 |     100 |     100 |                   
 src/admin         |      94 |    95.52 |   89.79 |   94.31 |                   
  ...atsDialog.tsx |     100 |     87.5 |     100 |     100 | 42                
  ...entDialog.tsx |     100 |      100 |     100 |     100 |                   
  ...ormDialog.tsx |     100 |      100 |     100 |     100 |                   
  ...ventsPage.tsx |   77.27 |    94.73 |   70.58 |   77.27 | 50,69-77          
  api.ts           |     100 |      100 |     100 |     100 |                   
  event-form.ts    |   96.29 |       95 |     100 |     100 | 47                
 src/api           |   88.57 |    95.45 |      75 |   89.65 |                   
  client.ts        |   91.66 |       95 |      60 |   94.73 | 40                
  session.ts       |      80 |      100 |     100 |   77.77 | 17-18             
  types.ts         |     100 |      100 |     100 |     100 |                   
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
 src/events        |   97.95 |       92 |    97.5 |   98.83 |                   
  BookButton.tsx   |     100 |      100 |     100 |     100 |                   
  ...ingDialog.tsx |   95.23 |       85 |     100 |     100 | 29,74,76          
  EventCard.tsx    |     100 |      100 |     100 |     100 |                   
  ...ltersForm.tsx |   94.44 |       50 |    92.3 |   94.11 | 48                
  EventsPage.tsx   |     100 |      100 |     100 |     100 |                   
  api.ts           |     100 |      100 |     100 |     100 |                   
  bookability.ts   |     100 |      100 |     100 |     100 |                   
  filters.ts       |     100 |      100 |     100 |     100 |                   
 src/layout        |     100 |      100 |     100 |     100 |                   
  AppLayout.tsx    |     100 |      100 |     100 |     100 |                   
 src/lib           |     100 |       75 |     100 |     100 |                   
  errors.ts        |     100 |       50 |     100 |     100 | 2                 
  format.ts        |     100 |      100 |     100 |     100 |                   
 src/ui            |    75.6 |    72.97 |   93.33 |   73.68 |                   
  Alert.tsx        |     100 |      100 |     100 |     100 |                   
  Brand.tsx        |     100 |      100 |     100 |     100 |                   
  Button.tsx       |     100 |      100 |     100 |     100 |                   
  Dialog.tsx       |    62.5 |    28.57 |     100 |   59.09 | 29-37             
  Pagination.tsx   |      80 |      100 |   66.66 |      75 | 13                
  QueryStates.tsx  |     100 |      100 |     100 |     100 |                   
  TextField.tsx    |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

## End to end (Playwright, real API and database)

```

Running 2 tests using 1 worker

  ✓  1 [chromium] › booking-journey.spec.ts:27:1 › admin lists an event, a customer books and cancels it (3.3s)
  ✓  2 [chromium] › booking-journey.spec.ts:96:1 › the events page works on a phone-sized screen (1.2s)

  2 passed (7.2s)
```
