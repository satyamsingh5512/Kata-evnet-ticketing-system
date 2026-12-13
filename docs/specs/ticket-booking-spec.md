# Spec: Event Ticket Booking System

## Overview
Users register, browse upcoming events and book tickets. Admins manage events and seats. The source
brief is `docs/assignment.md`; this spec turns it into testable behaviour and records every decision
the brief leaves open.

Risk: **HIGH** for booking and cancellation (money-like totals, concurrent writes to one seat
count) and for auth. **MODERATE** for everything else.

## Decisions the brief leaves open
| Question | Decision | Why |
|---|---|---|
| How does an admin account exist? | `npm run seed -w backend` creates one from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Register always creates a normal user. | Letting the register body choose a role is a privilege-escalation hole. |
| Do event list and search need login? | Yes. | The brief lists them under "Events (Protected)". |
| What is "upcoming"? | `startsAt` is later than now. List and search only return upcoming events, soonest first. | A booking site has no use for showing events you can no longer book. |
| How is money stored? | Integer minor units (`priceInCents`). | Avoids floating point rounding in totals. |
| Can `PUT /api/events/:id` change seats? | No. Seats change through bookings, cancellations and `add-seats` only. | An admin overwriting the count while bookings run would lose updates. |
| What happens to an event with confirmed bookings on delete? | Rejected with a clear error. | Silently deleting paid bookings loses customer data. |
| Event codes | 3 to 20 letters, digits or dashes, stored upper-case, unique ignoring case. | `ROCK-01` and `rock-01` would confuse customers. |
| Lists can grow large | List and search are paginated (`page`, `pageSize` up to 50). | Keeps response size bounded as events grow. |

Errors use these statuses: 400 invalid input, 401 missing or bad token, 403 not allowed, 404 not
found, 409 the request conflicts with current state (duplicate code, not enough seats, event already
started, already cancelled). Every error body has a human-readable `message`.

## Slice 1: Register
- [x] A visitor can register with name, email and password and gets back the user without the password
- [x] A new account always has the USER role, even if the request asks for ADMIN
- [x] Registering with an email that already exists is rejected
- [x] Email is matched ignoring case, so `A@x.com` and `a@x.com` are the same account
- [x] Registration is rejected when the email is invalid, the name is empty or the password is shorter than 8 characters
- [x] The password is never stored in plain text

## Slice 2: Log in
- [x] A registered user can log in with email and password and receives an access token and their profile
- [x] Login with a wrong password is rejected with the same message as an unknown email
- [x] Protected endpoints reject requests with no token
- [x] Protected endpoints reject requests with an invalid or expired token

## Slice 3: Admin creates an event
- [x] An admin can create an event with code, name, venue, category, start date and time, price and seats
- [x] A normal user cannot create an event
- [x] Creating an event with a code that already exists (ignoring case) is rejected with a clear error
- [x] Creation is rejected when a field is missing, the category is unknown, the price or seats are negative or not whole numbers, or the start time is in the past
- [x] Two admins creating the same code at the same moment produce exactly one event

## Slice 4: Browse upcoming events
- [x] A logged-in user sees upcoming events sorted by start time, soonest first
- [x] Events that have already started are not listed
- [x] Results are paginated and report the total count

## Slice 5: Search events
- [x] Users can search by part of the name, ignoring case
- [x] Users can filter by venue, category, a start date range and a price range
- [x] Filters combine, so every returned event matches all given filters
- [x] An invalid filter (unknown category, min price above max price, from date after to date) is rejected

## Slice 6: Admin updates and deletes an event
- [x] An admin can update an event's code, name, venue, category, start time and price
- [x] Updating an event to a code another event already uses is rejected with a clear error
- [x] Keeping an event's own code during an update is allowed
- [x] An admin can delete an event that has no confirmed bookings
- [x] Deleting an event with confirmed bookings is rejected (done after slice 7, see plan log)
- [x] Normal users cannot update or delete events
- [x] Updating or deleting an unknown event returns not found

## Slice 7: Book tickets
- [x] A user can book tickets for an upcoming event and seats available drop by that number
- [x] The booking stores the user, event, tickets, total price (ticket price times tickets), booking time and status CONFIRMED
- [x] The total keeps the price at booking time when the event price changes later
- [x] Ticket counts that are not whole numbers or below 1 are rejected and seats do not change
- [x] Booking more tickets than seats available is rejected and seats do not change
- [x] Booking an event that has already started is rejected
- [x] Booking an unknown event returns not found
- [x] When many users book at once, seats never go below zero and every confirmed ticket has a seat

## Slice 8: Admin adds seats
- [x] An admin can add a whole number of seats (at least 1) to an event
- [x] A normal user cannot add seats
- [x] Adding seats to an unknown event returns not found

## Slice 9: My bookings
- [x] A user sees their own bookings with the event details, newest first
- [x] A user never sees another user's bookings

## Slice 10: Cancel a booking
- [x] The user who made a booking can cancel it before the event starts, and its tickets return to seats available
- [x] A cancelled booking keeps its record with status CANCELLED
- [x] Another user cannot cancel the booking
- [x] A booking cannot be cancelled twice, including two cancel requests at the same moment
- [x] A booking for an event that has started cannot be cancelled

## Slice 11: Frontend auth
- [x] Visitors can register and log in from forms that show field errors and server errors
- [x] Logged-out visitors are sent to the login page when they open a protected page
- [x] Users can log out

## Slice 12: Frontend event dashboard
- [x] The home page lists upcoming events with name, venue, category, date, price and seats left
- [x] Users can search by name and filter by category, venue, dates and price
- [x] The page has loading, empty and error states

## Slice 13: Frontend booking
- [x] Each event has a Book button that lets the user choose a ticket count and shows the total before confirming
- [x] The Book button is disabled when the event is sold out or has started, with the reason shown
- [x] After booking, seats left update and the user sees a confirmation

## Slice 14: Frontend My Bookings
- [x] The My Bookings page lists the user's bookings with status and total
- [x] Bookings that can still be cancelled show a Cancel button that asks for confirmation

## Slice 15: Frontend admin
- [x] Admins can create, edit and delete events from forms that show validation and server errors
- [x] Admins can add seats to an event
- [x] Admin controls are hidden from normal users

## Slice 16: Performance and hardening (added after slice 15, measured in docs/scaling.md)
- [x] Repeated list and search requests are served from a short-lived cache
- [x] Seat counts are always current, even on a cached page
- [x] An admin change to events shows on the next request
- [x] Events deleted elsewhere drop off a cached page
- [x] Paging deeper into a search reuses the total counted for the first page
- [x] Past 1,000 matches the total is reported as 1,000+ and paging still works
- [x] Passwords are hashed with scrypt; accounts with older bcrypt hashes can still log in and are upgraded
- [x] Login and register are limited per client per minute, with a clear message and a retry time
- [x] A public health check reports whether the database is reachable
- [x] Responses are compressed for clients that accept it

## Slice 17: Featured events carousel
- [x] The events page shows the first five upcoming events in a rotating featured region
- [x] Previous, next and dot controls move to the chosen event and work from the keyboard
- [x] Rotation pauses when the user pauses it, hovers it, focuses within it, or prefers reduced motion
- [x] A featured event can be booked through the existing booking dialog
- [x] The carousel has loading, empty and error states independent of the main event list
- [x] The carousel uses event data and CSS artwork, with no fabricated posters or copyrighted imagery

## Slice 18: Gemini booking assistant
- [x] A logged-in user can ask the assistant to find events by name, venue, category, date or price
- [x] Gemini receives only allowlisted search and booking-proposal tools with validated arguments
- [x] The assistant can prepare a proposal with the current event, ticket count and estimated total
- [x] A proposal never changes seats or creates a booking
- [x] Booking occurs only after the user presses an explicit Confirm booking button
- [x] Confirmation uses the authenticated user and the existing atomic booking service
- [x] Sold-out, started, changed-price and insufficient-seat failures are shown from the booking service
- [x] Assistant requests have bounded history, message length, result count and tool iterations
- [x] The Gemini API key remains on the backend and tests use a fake model gateway
- [x] The assistant page has loading, empty, error and keyboard-accessible states

## Out of scope
- Payments, refunds, emails and seat maps
- Refresh tokens and password reset (tokens expire after 1 day; the user logs in again)
- Temporary seat holds during checkout
- Admin cancelling other users' bookings
- A cache and rate limiter shared between API instances (both are per process today)

## Technical context
- Backend: NestJS 12 (ESM), Prisma 7, PostgreSQL. Frontend: React 19, Vite, Tailwind 4, TanStack Query.
- Seat counts change only through single conditional `UPDATE` statements so concurrent requests
  cannot oversell. A database `CHECK (seats_available >= 0)` is the last line of defence.

[ ] Reviewed

## Slice 19: Public landing page
Layout follows the usual Indian ticketing home page (header search, category strip, hero banner,
poster rows, category tiles) with this app's own brand, copy and CSS artwork. Event data stays behind
login, as the brief requires.
- [x] A signed-out visitor at `/` sees a landing page with Log in and Create an account links and category tiles, and no event data is requested
- [x] A signed-in user at `/` sees the featured carousel, a Recommended events row and category tiles
- [x] The full events list moves to `/events`; the Events link and "See all" open it
- [x] A category tile opens the events list filtered to that category
- [x] The header search opens the events list filtered by name
- [x] `/events` still sends signed-out visitors to the login page

## Slice 20: Motion and smooth scrolling
CSS and browser APIs only, no animation library. Every effect stops under `prefers-reduced-motion`.
- [x] The recommended row snap-scrolls and has left and right arrow buttons that scroll it smoothly
- Visual only, checked in the browser: sticky blurred header, scroll-reveal sections, hero crossfade with slow zoom and a countdown on the active dot, poster hover zoom, page crossfades through the View Transitions API

## Slice 21: Assistant widget with booking status and cancellation
Risk: **HIGH** (the model can now see a user's bookings and prepare a cancellation).
- [x] The assistant can list the signed-in user's own bookings with status, tickets, total and event, and never another user's
- [x] The assistant can prepare a cancellation proposal for the user's own confirmed booking of an event that has not started
- [x] A cancellation proposal never cancels anything; an already-cancelled, started or unknown booking comes back to the model as a tool error
- [x] Cancellation happens only when the user presses Confirm cancellation, which calls the existing `POST /api/bookings/:id/cancel`
- [x] Signed-in users see a floating assistant button in the bottom-right corner on every page; signed-out visitors do not
- [x] The button opens a chat panel that can be closed with its close button or Escape and keeps the conversation while open and closed
- [x] The panel shows bookings from an answer with their status, and booking and cancellation proposals with explicit Confirm buttons

## Slice 22: Discovery landing page
Layout follows a ticketing city home page. All branding, titles and copy are original; movies,
ratings and the themed event rows are mock data in `frontend/src/discover/catalog.json` and are not
bookable. Real, bookable events stay on `/events` and in the signed-in "Recommended events" row.
- [x] Sticky navbar with logo, a search box that suggests movies and events while typing, a city picker popup and Sign in
- [x] Secondary nav: Movies, Stream, Events, Plays, Sports, Activities; List your show, Corporates, Offers, Gift Cards
- [x] Hero carousel with peeking slides, autoplay every 4 seconds, arrows, dots and a pause control
- [x] Rows: Recommended Movies, a promo banner, The Best of Live Events, Laughter Therapy, Premieres, Outdoor Events, Top Games & Sports, all through one `CardRow`
- [x] Explore Fun Activities tile grid and a dark footer with city-aware links
- [x] Choosing a city updates the heading and filters every row; the choice is remembered
- [x] Rows scroll with arrows, the mouse wheel, mouse drag and touch, and snap to cards
- [x] Images lazy-load behind shimmer placeholders; skeleton rows show while the catalog loads
- [x] Mobile: hamburger menu, compact search, two cards with a peek, and a bottom tab bar
- [x] At least 10 movies and 8 events per row for every city

## Slice 23: No dead pages
- [x] Every internal link reachable from the home page, two clicks deep, opens a page with a real heading, and every `#anchor` exists
- [x] Movie cards open `/movies/:id` with synopsis, running time and a More like this row
- [x] Themed event cards open `/experiences/:id`; Book tickets searches the real events list, and `npm run seed:discover -w backend` puts those events in the database so it finds them
- [x] Activity tiles open `/activities/:id` with places and prices
- [x] Stream, Offers, List your show, Corporates, Gift Cards, About, Help, Terms and Privacy are real pages
- [x] Social icons open real external sites in a new tab
- [x] Unknown paths and unknown movie, experience or activity ids show a 404 page with a way home
