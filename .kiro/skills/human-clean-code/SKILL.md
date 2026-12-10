---
name: human-clean-code
description: Use whenever writing, editing or reviewing code in this project. Enforces clean, readable, human-written code style.
---

# Human, clean code

## Naming
- Names say what a thing is or does: `calculateTicketTotal`, `isSeatAvailable`.
- Booleans read like questions (`isSoldOut`, `hasPaid`). No `data`, `temp`, `obj`, `x`.

## Functions
- One job per function, short, few parameters (3 or fewer; otherwise pass an object).
- Early returns instead of deep nesting.

## Structure
- Separate layers: routes -> services -> data access. No business logic in route handlers.
- No duplicated logic; extract only when it appears a third time.
- No premature abstraction. Prefer the simplest thing that works.

## Comments and errors
- Comments explain why, not what. No commented-out code.
- Fail loudly with clear error messages. Validate input at the boundary.
- Never swallow errors with empty catch blocks.

## Human feel
- Write like a thoughtful junior-to-mid developer: plain, consistent, a little pragmatic.
- Avoid over-engineering, needless patterns, or boilerplate "enterprise" layers.
- No AI-style noise: no verbose docstrings on obvious functions, no emoji in code or logs.
- Match the existing project's formatting and conventions exactly.

## Before finishing
- Run the linter and tests. Remove console.logs and unused imports.
