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
- [ ] Deleting an event with confirmed bookings is rejected (needs bookings, done after slice 7)
- [x] Normal users cannot update or delete events
- [x] Updating or deleting an unknown event returns not found

## Slice 7: Book tickets
- [ ] A user can book tickets for an upcoming event and seats available drop by that number
- [ ] The booking stores the user, event, tickets, total price (ticket price times tickets), booking time and status CONFIRMED
- [ ] The total keeps the price at booking time when the event price changes later
- [ ] Ticket counts that are not whole numbers or below 1 are rejected and seats do not change
- [ ] Booking more tickets than seats available is rejected and seats do not change
- [ ] Booking an event that has already started is rejected
- [ ] Booking an unknown event returns not found
- [ ] When many users book at once, seats never go below zero and every confirmed ticket has a seat

## Slice 8: Admin adds seats
- [ ] An admin can add a whole number of seats (at least 1) to an event
- [ ] A normal user cannot add seats
- [ ] Adding seats to an unknown event returns not found

## Slice 9: My bookings
- [ ] A user sees their own bookings with the event details, newest first
- [ ] A user never sees another user's bookings

## Slice 10: Cancel a booking
- [ ] The user who made a booking can cancel it before the event starts, and its tickets return to seats available
- [ ] A cancelled booking keeps its record with status CANCELLED
- [ ] Another user cannot cancel the booking
- [ ] A booking cannot be cancelled twice, including two cancel requests at the same moment
- [ ] A booking for an event that has started cannot be cancelled

## Slice 11: Frontend auth
- [ ] Visitors can register and log in from forms that show field errors and server errors
- [ ] Logged-out visitors are sent to the login page when they open a protected page
- [ ] Users can log out

## Slice 12: Frontend event dashboard
- [ ] The home page lists upcoming events with name, venue, category, date, price and seats left
- [ ] Users can search by name and filter by category, venue, dates and price
- [ ] The page has loading, empty and error states

## Slice 13: Frontend booking
- [ ] Each event has a Book button that lets the user choose a ticket count and shows the total before confirming
- [ ] The Book button is disabled when the event is sold out or has started, with the reason shown
- [ ] After booking, seats left update and the user sees a confirmation

## Slice 14: Frontend My Bookings
- [ ] The My Bookings page lists the user's bookings with status and total
- [ ] Bookings that can still be cancelled show a Cancel button that asks for confirmation

## Slice 15: Frontend admin
- [ ] Admins can create, edit and delete events from forms that show validation and server errors
- [ ] Admins can add seats to an event
- [ ] Admin controls are hidden from normal users

## Out of scope
- Payments, refunds, emails and seat maps
- Refresh tokens and password reset (tokens expire after 1 day; the user logs in again)
- Temporary seat holds during checkout
- Admin cancelling other users' bookings
- Rate limiting

## Technical context
- Backend: NestJS 12 (ESM), Prisma 7, PostgreSQL. Frontend: React 19, Vite, Tailwind 4, TanStack Query.
- Seat counts change only through single conditional `UPDATE` statements so concurrent requests
  cannot oversell. A database `CHECK (seats_available >= 0)` is the last line of defence.

[ ] Reviewed
