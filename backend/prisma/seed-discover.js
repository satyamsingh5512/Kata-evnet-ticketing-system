// Puts the themed events from the home page catalog (Laughter Therapy, Outdoor Events, Top Games &
// Sports) into the database as real, bookable events, so "Book tickets" on their pages finds them.
// They are made-up demo listings. Safe to run more than once: existing codes are skipped.
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) throw new Error('Set DATABASE_URL in backend/.env before seeding.');

const SEATS_PER_EVENT = 80;
const catalogUrl = new URL('../../frontend/src/discover/catalog.json', import.meta.url);
const catalog = JSON.parse(await readFile(catalogUrl, 'utf8'));

// One listing per event. A city-only event gets its city in the venue; the rest are listed once.
const toRow = (event) => ({
  code: `DISC-${event.id.toUpperCase()}`,
  name: event.title,
  venue: event.cities.length === 1 ? `${event.venue}, ${event.cities[0]}` : event.venue,
  category: event.category,
  // Shows start at 7 pm India time on the listed date.
  startsAt: new Date(`${event.date}T19:00:00+05:30`),
  priceInCents: event.priceFrom * 100,
});

const now = Date.now();
const rows = catalog.events.map(toRow).filter((row) => row.startsAt.getTime() > now);

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();
let created = 0;
for (const row of rows) {
  const result = await client.query(
    // Columns are timestamp without time zone holding UTC (Prisma's convention), so convert explicitly.
    `INSERT INTO events (id, code, name, venue, category, starts_at, price_in_cents, seats_available, updated_at)
     VALUES ($1, $2, $3, $4, $5, ($6::timestamptz AT TIME ZONE 'UTC'), $7, $8, now())
     ON CONFLICT (code) DO NOTHING`,
    [randomUUID(), row.code, row.name, row.venue, row.category, row.startsAt.toISOString(), row.priceInCents, SEATS_PER_EVENT],
  );
  created += result.rowCount ?? 0;
}
await client.end();
console.log(`Discover events ready: ${created} added, ${rows.length - created} already there (codes start with DISC-).`);
