// Measures the API's main queries on a large dataset so index changes are judged by numbers.
// Starts its own throwaway Postgres, applies the migrations, loads the data, then prints
// median timings and the plan node each query used.
//
//   node scripts/benchmark-queries.js            (200k events, 500k bookings)
//   EVENTS=50000 node scripts/benchmark-queries.js
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const EVENTS = Number(process.env.EVENTS ?? 200_000);
const USERS = 20_000;
const BOOKINGS = EVENTS * 2.5;
const RUNS = 7;
const PORT = 55434;
const url = `postgresql://postgres:postgres@localhost:${PORT}/bench`;
const dataDir = join(import.meta.dirname, '..', '.pgdata-bench');

const queries = {
  'List upcoming, page 1': `SELECT id FROM events WHERE starts_at > now() ORDER BY starts_at, id LIMIT 20`,
  'List upcoming, page 50': `SELECT id FROM events WHERE starts_at > now() ORDER BY starts_at, id LIMIT 20 OFFSET 980`,
  'Count upcoming': `SELECT count(*) FROM events WHERE starts_at > now()`,
  'Search name contains "rock"': `SELECT id FROM events WHERE starts_at > now() AND name ILIKE '%rock%' ORDER BY starts_at, id LIMIT 20`,
  'Count name contains "rock"': `SELECT count(*) FROM events WHERE starts_at > now() AND name ILIKE '%rock%'`,
  'Search name with no match': `SELECT id FROM events WHERE starts_at > now() AND name ILIKE '%qwerty%' ORDER BY starts_at, id LIMIT 20`,
  'Search venue contains "pune"': `SELECT id FROM events WHERE starts_at > now() AND venue ILIKE '%pune%' ORDER BY starts_at, id LIMIT 20`,
  'Category + price range': `SELECT id FROM events WHERE starts_at > now() AND category = 'THEATRE' AND price_in_cents BETWEEN 50000 AND 60000 ORDER BY starts_at, id LIMIT 20`,
  'Count category + price range': `SELECT count(*) FROM events WHERE starts_at > now() AND category = 'THEATRE' AND price_in_cents BETWEEN 50000 AND 60000`,
  "A user's bookings": `SELECT id FROM bookings WHERE user_id = (SELECT id FROM users OFFSET 77 LIMIT 1) ORDER BY booked_at DESC`,
  'Confirmed bookings for an event': `SELECT count(*) FROM bookings WHERE event_id = (SELECT id FROM events OFFSET 1234 LIMIT 1) AND status = 'CONFIRMED'`,
};

async function loadData(client) {
  const words = ['Rock', 'Jazz', 'Indie', 'Comedy', 'Startup', 'Cricket', 'Football', 'Shakespeare', 'Opera', 'Poetry', 'Tech', 'Design'];
  const cities = ['Pune', 'Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata', 'Hyderabad', 'Jaipur'];
  await client.query(`
    INSERT INTO users (id, name, email, password_hash)
    SELECT gen_random_uuid()::text, 'User ' || i, 'user' || i || '@bench.test', 'x'
    FROM generate_series(1, ${USERS}) AS i`);
  await client.query(`
    INSERT INTO events (id, code, name, venue, category, starts_at, price_in_cents, seats_available, updated_at)
    SELECT gen_random_uuid()::text,
           'B-' || i,
           (ARRAY[${words.map((w) => `'${w}'`)}])[1 + i % ${words.length}] || ' Night ' || i,
           'Hall ' || (i % 300) || ', ' || (ARRAY[${cities.map((c) => `'${c}'`)}])[1 + i % ${cities.length}],
           (ARRAY['CONCERT','CONFERENCE','SPORTS','THEATRE'])[1 + i % 4]::"EventCategory",
           now() - interval '365 days' + (i * interval '1 minute') * (730 * 24 * 60 / ${EVENTS}),
           (i * 7919) % 500000,
           i % 500,
           now()
    FROM generate_series(1, ${EVENTS}) AS i`);
  await client.query(`
    INSERT INTO bookings (id, user_id, event_id, tickets, total_in_cents, status)
    SELECT gen_random_uuid()::text, u.id, e.id, 1 + b % 4, 1000,
           CASE WHEN b % 10 = 0 THEN 'CANCELLED' ELSE 'CONFIRMED' END::"BookingStatus"
    FROM generate_series(1, ${BOOKINGS}) AS b
    JOIN (SELECT id, row_number() OVER () AS n FROM users) u ON u.n = 1 + b % ${USERS}
    JOIN (SELECT id, row_number() OVER () AS n FROM events) e ON e.n = 1 + (b * 31) % ${EVENTS}`);
  await client.query('ANALYZE');
}

async function measure(client, sql) {
  const timings = [];
  let scan = '';
  for (let run = 0; run < RUNS; run++) {
    const { rows } = await client.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${sql}`);
    const [{ Plan, 'Execution Time': executionTime }] = rows[0]['QUERY PLAN'];
    timings.push(executionTime);
    scan = describeScans(Plan).join(', ');
  }
  timings.sort((a, b) => a - b);
  return { median: timings[Math.floor(RUNS / 2)], scan };
}

function describeScans(plan) {
  const own = plan['Node Type'].includes('Scan') ? [`${plan['Node Type']}${plan['Index Name'] ? ` (${plan['Index Name']})` : ''}`] : [];
  return [...own, ...(plan.Plans ?? []).flatMap(describeScans)].filter((scan) => !scan.includes('users'));
}

rmSync(dataDir, { recursive: true, force: true });
const postgres = new EmbeddedPostgres({ databaseDir: dataDir, port: PORT, user: 'postgres', password: 'postgres', persistent: false, onLog: () => {} });
await postgres.initialise();
await postgres.start();
try {
  await postgres.createDatabase('bench');
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  console.error(`Loading ${EVENTS} events, ${USERS} users and ${BOOKINGS} bookings...`);
  await loadData(client);

  console.log(`| Query (${EVENTS.toLocaleString('en')} events) | Median ms | Plan |`);
  console.log('|---|---:|---|');
  for (const [label, sql] of Object.entries(queries)) {
    const { median, scan } = await measure(client, sql);
    console.log(`| ${label} | ${median.toFixed(2)} | ${scan} |`);
  }
  await client.end();
} finally {
  await postgres.stop();
  rmSync(dataDir, { recursive: true, force: true });
}
