# How to read this AI history

This folder is my raw AI collaboration log for the kata, plus this index to navigate it. The
transcripts are unedited (see `README.md` in this folder for the only redactions, all credentials or
local paths). This index is the documentation layer on top: it maps the sessions to the spec slices
and the exact commits, so a reviewer can jump from a prompt to the code it produced.

## Method

Every feature followed the same loop, driven from `docs/specs/ticket-booking-spec.md`:

```
spec slice  ->  test: … (red, failing)  ->  feat: … (green, passing)  ->  refactor: (optional)
```

Tests were never written to fit the code after the fact. Each `test:` commit is a failing test for
one acceptance criterion; the following `feat:` commit is the smallest change that makes it pass.
An acceptance box in the spec was ticked only once a passing test covered it. Every commit made with
AI help carries `Co-authored-by: Kiro`.

## Sessions

| File | Dates | Scope |
| --- | --- | --- |
| `01-backend-build-carousel-and-assistant.jsonl` | 10–11 Dec | Slices 1–18: backend, frontend, performance/hardening, featured carousel, Gemini assistant |
| `02-discovery-landing-and-pages.jsonl` | 13 Dec | Slices 19–23: restyle, landing page, motion, assistant widget, discovery page, no dead pages, submission |

To page through a transcript: `jq -rc '{role: .role, t: (.content|tostring|.[0:160])}' prompts/01-*.jsonl`
(or open it in an editor that wraps long lines).

## Slice → commit map

Each row is a traceable unit of work: the spec slice, the failing-test commit, and the commit that
made it pass. Find the full message with `git show <hash>`.

| Slice | red (`test:`) | green (`feat:`) |
| --- | --- | --- |
| 1 Register | `2f8df63` | `213e5e2` |
| 2 Log in, JWT, protected-by-default | `a5ae6c0` | `3aeb512` |
| 3 Admin creates event (unique code) | `0b7b06e` | `7f300b0` |
| 4 Browse upcoming, paginated | `7c0773c` | `be39582` |
| 5 Search (name, venue, category, date, price) | `20a9c75` | `5ea081e` |
| 6 Admin update / delete | `e059fa9` | `cbf8441` |
| 6b Refuse delete with confirmed bookings | `2973d3a` | `0c860d0` |
| 7 Book tickets, no oversell | `9833de5` | `4b55e87` |
| 8 Admin adds seats | `33903ff` | `dffced8` |
| 9 My bookings | `a629070` | `9f6454d` |
| 10 Cancel a booking (once, before start) | `2e6ae6f` | `b923664` |
| 11 Frontend auth | `c731b83` | `def7e19` |
| 12 Event dashboard | `3704eec` | `29a13c1` |
| 13 Book from a card | `510b268` | `a1f68fa` |
| 14 My Bookings page | `958e6d8` | `627dc1f` |
| 15 Admin screen | `1509ab4` | `2600cbe` |
| 17 Featured carousel | `29e9dcc` | `ed27268` |
| 18 Gemini assistant (API + page) | `89c5ad1`, `d76755b` | `57ed1cc`, `db26b99` |
| 18b Rate-limit assistant | `88c326c` | `a157e8e` |
| 19 Public landing page | `53e5169` | `0bcde1f` |
| 20 Motion and smooth scrolling | `4f5488e` | `3e3c133` |
| 21 Assistant: status + cancellation | `a6d7ea2`, `6215e98` | `7066b42`, `f86829a` |
| 22 Discovery landing page | `8b5def0` | `058ccd7` |
| 23 No dead pages | `66a6798` | `f5773cf` |

Slice 16 (performance and hardening) was measured, not guessed: trigram/category indexes
(`397791c`), the event-list cache (`2785fdd`→`c51749e`), one-statement booking (`48fdc0e`), one
shared count per search (`175928e`→`c442b23`), scrypt with bcrypt upgrade (`a11b464`→`b4efe4b`),
capped totals (`9ff49aa`→`2f168b6`) and rate limiting (`b4e4193`→`64f82bc`). Numbers are in
`docs/scaling.md`.

## Where I steered or corrected the AI (searchable in the transcripts)

- **Proved the concurrency instead of trusting it** — ran the 30-bookings-at-10-seats test against a
  deliberately naive read-then-write booking and watched it oversell (`4b55e87`).
- **Refused scope creep** — declined to copy a real site's logos/images/assets, and declined MongoDB
  because the oversell guarantee rests on a single conditional SQL `UPDATE` with a row lock.
- **Caught lucky-pass tests** — one shared database state between files, one raced a real timer; both
  fixed to be order- and timing-independent (`9424c73`).
- **Accessibility and contrast were checked, not assumed** — the bright accent failed WCAG for text,
  so text buttons use the darker red; measured, not eyeballed.
