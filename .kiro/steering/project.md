# Project rules: Event Ticket Booking kata

The brief is in `docs/assignment.md`. The spec is `docs/specs/ticket-booking-spec.md` and the
plan is `docs/plans/ticket-booking-plan.md`. Read both before changing behaviour.

## Process (adapted from Incubyte's Bee workflow: spec, plan, then slice by slice)
- Tests come first. Each behaviour lands as a `test:` commit that fails, then a `feat:` commit that
  makes it pass, then an optional `refactor:` commit. Never squash these.
- Every commit made with AI help ends with two blank lines and
  `Co-authored-by: Kiro <kiro@users.noreply.github.com>`.
- Tick an acceptance criterion in the spec only when a passing test covers it.

## Code
- Follow the `human-clean-code` skill, then Bee's `clean-code` and `tdd-practices` skills.
- Backend layering: controller (HTTP only) -> service (business rules) -> Prisma. No business logic
  in controllers.
- Seat counts change only through single conditional SQL updates, never read-then-write.

## Commands
- Backend tests: `npm test -w backend` (unit + integration against an embedded Postgres)
- Frontend tests: `npm test -w frontend`
- Lint: `npm run lint`
