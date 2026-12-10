// Measures the API's main queries on a large dataset so index changes are judged by numbers.
// Prints median EXPLAIN ANALYZE timings and the scans each query used.
//
//   node scripts/benchmark-queries.js            (200k events, 500k bookings)
//   EVENTS=50000 node scripts/benchmark-queries.js
import { startBenchDatabase } from './bench-database.js';

const EVENTS = Number(process.env.EVENTS ?? 200_000);
const RUNS = 7;

const queries = {
  'List upcoming, page 1': `SELECT id FROM events WHERE starts_at > now() ORDER BY starts_at, id LIMIT 20`,
  'List upcoming, page 50': `SELECT id FROM events WHERE starts_at > now() ORDER BY starts_at, id LIMIT 20 OFFSET 980`,
  'Count upcoming': `SELECT count(*) FROM events WHERE starts_at > now()`,
  'Count upcoming, capped at 1,001': `SELECT count(*) FROM (SELECT 1 FROM events WHERE starts_at > now() LIMIT 1001) AS capped`,
  'Search name contains "rock"': `SELECT id FROM events WHERE starts_at > now() AND name ILIKE '%rock%' ORDER BY starts_at, id LIMIT 20`,
  'Count name contains "rock"': `SELECT count(*) FROM events WHERE starts_at > now() AND name ILIKE '%rock%'`,
  'Count name contains "rock", capped at 1,001': `SELECT count(*) FROM (SELECT 1 FROM events WHERE starts_at > now() AND name ILIKE '%rock%' LIMIT 1001) AS capped`,
  'Search name with no match': `SELECT id FROM events WHERE starts_at > now() AND name ILIKE '%qwerty%' ORDER BY starts_at, id LIMIT 20`,
  'Search venue contains "pune"': `SELECT id FROM events WHERE starts_at > now() AND venue ILIKE '%pune%' ORDER BY starts_at, id LIMIT 20`,
  'Category + price range': `SELECT id FROM events WHERE starts_at > now() AND category = 'THEATRE' AND price_in_cents BETWEEN 50000 AND 60000 ORDER BY starts_at, id LIMIT 20`,
  'Count category + price range': `SELECT count(*) FROM events WHERE starts_at > now() AND category = 'THEATRE' AND price_in_cents BETWEEN 50000 AND 60000`,
  "A user's bookings": `SELECT id FROM bookings WHERE user_id = (SELECT id FROM users OFFSET 77 LIMIT 1) ORDER BY booked_at DESC`,
  'Confirmed bookings for an event': `SELECT count(*) FROM bookings WHERE event_id = (SELECT id FROM events OFFSET 1234 LIMIT 1) AND status = 'CONFIRMED'`,
};

async function measure(client, sql) {
  const timings = [];
  let scans = '';
  for (let run = 0; run < RUNS; run++) {
    const { rows } = await client.query(`EXPLAIN (ANALYZE, FORMAT JSON) ${sql}`);
    const [{ Plan, 'Execution Time': executionTime }] = rows[0]['QUERY PLAN'];
    timings.push(executionTime);
    scans = describeScans(Plan).join(', ');
  }
  timings.sort((a, b) => a - b);
  return { median: timings[Math.floor(RUNS / 2)], scans };
}

function describeScans(plan) {
  const own = plan['Node Type'].includes('Scan')
    ? [`${plan['Node Type']}${plan['Index Name'] ? ` (${plan['Index Name']})` : ''}`]
    : [];
  return [...own, ...(plan.Plans ?? []).flatMap(describeScans)];
}

const database = await startBenchDatabase({ events: EVENTS, users: 20_000, bookings: EVENTS * 2.5 });
try {
  console.log(`| Query (${EVENTS.toLocaleString('en')} events) | Median ms | Plan |`);
  console.log('|---|---:|---|');
  for (const [label, sql] of Object.entries(queries)) {
    const { median, scans } = await measure(database.client, sql);
    console.log(`| ${label} | ${median.toFixed(2)} | ${scans} |`);
  }
} finally {
  await database.stop();
}
