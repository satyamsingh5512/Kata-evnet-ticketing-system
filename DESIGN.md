# Design direction: Box Office

Reading this as: a ticket booking web app for people buying seats to concerts, talks, matches and
plays, in a printed-ticket style, dial **ENERGY 2 / RHYTHM 1 / MOTION 1**.

Status: proposed by Kiro, not yet confirmed by the product owner. Change anything here and the UI
follows it.

## Identity
The app should feel like a box office counter, not a dashboard. The thing people are buying is a
ticket, so the main surfaces look like one.

**Identity motif: the ticket stub.** Each event card has a date stub on the left, split from the
details by a dashed perforation line with two notches. Bookings use the same stub. Nothing else in
the app uses this shape, so it stays special.

## Typography
| Role | Face | Why |
|---|---|---|
| Display: event names, dates on the stub, prices, page titles | Barlow Condensed 600/700, often upper-case | Condensed type is what printed tickets and venue boards use. It also fits long event names on mobile. |
| Body: everything else | Source Sans 3 400/600 | Plain and very readable at small sizes in forms and lists. |

Both are self-hosted through Fontsource, so there are no third-party requests.

## Colour
| Token | Value | Use |
|---|---|---|
| `paper` | `#F6F1E7` | Page background. Warm off-white like ticket card stock. |
| `card` | `#FFFDF8` | Ticket and form surfaces. |
| `ink` | `#1C1A17` | Text and borders. 15.4:1 on paper. |
| `ink-muted` | `#5C564D` | Secondary text. 6.5:1 on paper. |
| `line` | `#D9D0BF` | Dividers and the perforation. Decorative only, never text. |
| `stamp` | `#B8311B` | The one accent: primary actions (Book, Create) and the sold-out stamp. White text on it is 6.0:1; as text on paper it is 5.3:1. |
| `ok` | `#2F6B3A` | Confirmed status. 6.3:1 on card. |

One accent only. Errors use `stamp` text plus an icon-free message in words, never colour alone.
Light theme only; there is no theme toggle, so there is one theme to get right.

## Shape, depth, motion
- Corners: 6px on tickets, 4px on inputs and buttons. No pill buttons.
- Depth: tickets get a 1px ink border and a hard 3px offset shadow in `line`, like a card resting on a
  counter. Nothing else casts a shadow.
- Motion: hover and focus states only, plus the dialog opening. All of it stops under
  `prefers-reduced-motion`.

## Layout
- One focal point per page: the event list on Events, the booking list on My Bookings, the table on
  Manage events.
- Filters sit in a single row above the list on desktop and collapse behind a "Filters" toggle on
  mobile.
- Max content width 72rem. Tap targets at least 44px.

## Copy
Plain and short, in the voice of a helpful box office clerk: "2 seats left", "Sold out",
"This show has started". No marketing lines, no invented numbers or testimonials. No em dashes.

## Logo
Text only: the word "Box Office" in Barlow Condensed with a small stub shape. Replace with a real
mark when there is one.
