# Design direction: Box Office

Reading this as: a ticket booking web app for people buying seats to concerts, talks, matches and
plays. The layout follows the familiar pattern of Indian ticketing sites (white top bar, dark
navigation strip, wide hero banner, a grid of poster tiles) with its own brand, colours and artwork.
No logos, images or code from any other site are used.

Status: proposed by Kiro, not yet confirmed by the product owner. Change anything here and the UI
follows it.

## Identity
- **Header**: white bar with the text logo and the signed-in user, then a dark `night` strip with the
  main navigation. Login and register pages show the same header so every page starts the same way.
- **Hero**: the featured carousel is a wide dark banner at the top of Events.
- **Poster tiles**: each event is a portrait tile with a photo for its category (three CC0 StockSnap
  photos per category, picked by event id so a tile keeps its photo). A dark gradient sits over the
  photo so the white name stays readable, and a black strip below it carries the date. The category
  gradient shows while the photo loads. Credits are in `frontend/public/images/events/CREDITS.md`.
- **Ticket stub**: bookings and assistant proposals keep the date stub with a dashed perforation,
  because those are the tickets the user already holds.

## Typography
Source Sans 3 at 400, 600 and 700 for everything, self-hosted through Fontsource. Sentence case, no
upper-case headings. Page titles are 24px bold.

## Colour
| Token | Value | Use |
|---|---|---|
| `paper` | `#F2F2F4` | Page background. |
| `card` | `#FFFFFF` | Tiles, forms, dialogs. |
| `ink` | `#222222` | Text. |
| `ink-muted` | `#666666` | Secondary text. 5.7:1 on white. |
| `line` | `#E2E2E6` | Borders and dividers. Decorative only, never text. |
| `night` | `#2B2D3A` | Navigation strip, hero banner, footer. |
| `stamp` | `#D32F4F` | The one accent: primary actions (Book, Log out, Create) and blocker labels. White text on it is 4.9:1. |
| `ok` | `#2F6B3A` | Confirmed status. |

Category gradients: concert fuchsia to orange, conference slate to cyan, sports green to lime,
theatre dark red to amber. White text sits on the dark end of each.

## Shape, depth, motion
- Corners: 12px on tiles, cards and dialogs; 8px on inputs and buttons.
- Depth: a soft 1-3px shadow instead of borders.
- Motion: tiles lift 4px on hover, carousel dots stretch for the active slide. All of it stops under
  `prefers-reduced-motion`.

## Layout
- Max content width 80rem. Event grid has 2 columns on mobile, then 3, 4 and 5.
- Filters sit in one row above the grid on desktop and collapse behind a "Filters" toggle on mobile.
- Tap targets at least 44px.

## Copy
Plain and short: "2 seats left", "Sold out", "This show has started". No marketing lines, no invented
numbers or testimonials. No em dashes.
