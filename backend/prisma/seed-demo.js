// Optional sample events for trying the app locally. These are made-up demo listings, not real events.
// Safe to run more than once: existing codes are skipped.
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const { DATABASE_URL } = process.env;
if (!DATABASE_URL) throw new Error('Set DATABASE_URL in backend/.env before seeding.');

const DAY = 24 * 60 * 60 * 1000;
// Show times are set in India time (UTC+05:30) whatever timezone the seed runs in.
const daysFromNow = (days, hour) => {
  const day = new Date(Date.now() + days * DAY).toISOString().slice(0, 10);
  return new Date(`${day}T${String(hour).padStart(2, '0')}:00:00+05:30`);
};

const demoEvents = [
  { code: 'DEMO-ROCK', name: 'Rock Night', venue: 'Phoenix Arena, Pune', category: 'CONCERT', startsAt: daysFromNow(3, 19), priceInCents: 150000, seats: 120 },
  { code: 'DEMO-JAZZ', name: 'Jazz by the Bay', venue: 'NCPA, Mumbai', category: 'CONCERT', startsAt: daysFromNow(9, 20), priceInCents: 80000, seats: 2 },
  { code: 'DEMO-CONF', name: 'Frontend Craft Conference', venue: 'Convention Centre, Bengaluru', category: 'CONFERENCE', startsAt: daysFromNow(14, 9), priceInCents: 350000, seats: 400 },
  { code: 'DEMO-T20', name: 'City Derby T20', venue: 'Wankhede Stadium, Mumbai', category: 'SPORTS', startsAt: daysFromNow(6, 19), priceInCents: 120000, seats: 0 },
  { code: 'DEMO-PLAY', name: 'The Glass Menagerie', venue: 'Prithvi Theatre, Mumbai', category: 'THEATRE', startsAt: daysFromNow(11, 18), priceInCents: 60000, seats: 45 },
  { code: 'DEMO-QUIZ', name: 'Pub Quiz Finals', venue: 'Social, Delhi', category: 'CONFERENCE', startsAt: daysFromNow(20, 20), priceInCents: 0, seats: 60 },
];

const client = new pg.Client({ connectionString: DATABASE_URL });
await client.connect();
for (const event of demoEvents) {
  await client.query(
    // Columns are timestamp without time zone holding UTC (Prisma's convention), so convert explicitly;
    // otherwise pg writes the machine's local time.
    `INSERT INTO events (id, code, name, venue, category, starts_at, price_in_cents, seats_available, updated_at)
     VALUES ($1, $2, $3, $4, $5, ($6::timestamptz AT TIME ZONE 'UTC'), $7, $8, now())
     ON CONFLICT (code) DO NOTHING`,
    [randomUUID(), event.code, event.name, event.venue, event.category, event.startsAt.toISOString(), event.priceInCents, event.seats],
  );
}
await client.end();
console.log(`Demo events ready (${demoEvents.length} codes starting with DEMO-).`);
