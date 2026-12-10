// Load-tests the event endpoints with and without the list cache on a large dataset.
// Needs a build first: npm run build -w backend && node scripts/benchmark-api.js
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { JwtService } from '@nestjs/jwt';
import autocannon from 'autocannon';
import { BENCH_DATABASE_URL, startBenchDatabase } from './bench-database.js';

const EVENTS = Number(process.env.EVENTS ?? 200_000);
const DURATION_SECONDS = Number(process.env.DURATION ?? 10);
const CONNECTIONS = 50;
const PORT = 3100;
const JWT_SECRET = 'benchmark-secret';

const scenarios = {
  'GET /api/events (page 1)': '/api/events',
  'GET /api/events/search?name=rock': '/api/events/search?name=rock',
  'GET /api/events/search?category=THEATRE&min/max price': '/api/events/search?category=THEATRE&minPriceInCents=50000&maxPriceInCents=60000',
};

function startApi(cacheTtlMs) {
  const api = spawn('node', [join(import.meta.dirname, '..', 'dist', 'src', 'main.js')], {
    env: { ...process.env, DATABASE_URL: BENCH_DATABASE_URL, JWT_SECRET, PORT: String(PORT), EVENT_LIST_CACHE_TTL_MS: String(cacheTtlMs) },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return new Promise((resolve) => {
    api.stdout.on('data', (chunk) => {
      if (String(chunk).includes('API listening')) resolve(api);
    });
  });
}

async function load(path, token, { method = 'GET', body } = {}) {
  const result = await autocannon({
    url: `http://localhost:${PORT}${path}`,
    connections: CONNECTIONS,
    duration: DURATION_SECONDS,
    method,
    body: body && JSON.stringify(body),
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
  });
  if (result.non2xx > 0) throw new Error(`${result.non2xx} non-2xx responses for ${path}`);
  return { requestsPerSecond: result.requests.average, p99: result.latency.p99, total: result.requests.total };
}

// Every request books 1 seat on the same event: the worst case, since all of them
// queue on one row lock. Afterwards the seat count must still add up exactly.
async function measureHotEventBooking(client, token) {
  const startingSeats = 10_000_000;
  const { rows } = await client.query(
    `INSERT INTO events (id, code, name, venue, category, starts_at, price_in_cents, seats_available, updated_at)
     VALUES (gen_random_uuid()::text, 'HOT-1', 'Hot Show', 'Arena', 'CONCERT', now() + interval '30 days', 100000, $1, now())
     RETURNING id`,
    [startingSeats],
  );
  const eventId = rows[0].id;
  const api = await startApi(30_000);
  try {
    const result = await load(`/api/events/${eventId}/book`, token, { method: 'POST', body: { tickets: 1 } });
    const check = await client.query(
      `SELECT e.seats_available, (SELECT coalesce(sum(tickets), 0) FROM bookings WHERE event_id = e.id) AS booked
       FROM events e WHERE e.id = $1`,
      [eventId],
    );
    const { seats_available: seatsLeft, booked } = check.rows[0];
    return { ...result, isBalanced: Number(seatsLeft) + Number(booked) === startingSeats, booked: Number(booked) };
  } finally {
    api.kill();
  }
}

const database = await startBenchDatabase({ events: EVENTS, users: 20_000, bookings: EVENTS * 2.5 });
const { rows } = await database.client.query('SELECT id FROM users LIMIT 1');
const token = new JwtService({ secret: JWT_SECRET }).sign({ sub: rows[0].id, role: 'USER' });
const results = {};
let hotBooking;

try {
  for (const [label, ttl] of [['No cache', 0], ['Cache (30 s TTL)', 30_000]]) {
    const api = await startApi(ttl);
    try {
      for (const [scenario, path] of Object.entries(scenarios)) {
        results[scenario] ??= {};
        results[scenario][label] = await load(path, token);
      }
    } finally {
      api.kill();
    }
  }
  hotBooking = await measureHotEventBooking(database.client, token);
} finally {
  await database.stop();
}

console.log(`${EVENTS.toLocaleString('en')} events, ${CONNECTIONS} connections, ${DURATION_SECONDS}s per run, one API process\n`);
console.log('| Endpoint | No cache: req/s | No cache: p99 ms | Cache: req/s | Cache: p99 ms |');
console.log('|---|---:|---:|---:|---:|');
for (const [scenario, byMode] of Object.entries(results)) {
  const off = byMode['No cache'];
  const on = byMode['Cache (30 s TTL)'];
  console.log(`| ${scenario} | ${off.requestsPerSecond.toFixed(0)} | ${off.p99} | ${on.requestsPerSecond.toFixed(0)} | ${on.p99} |`);
}

console.log(
  `\nBooking 1 ticket at a time on one event: ${hotBooking.requestsPerSecond.toFixed(0)} bookings/s, ` +
    `p99 ${hotBooking.p99} ms, ${hotBooking.booked} bookings made, ` +
    `seats and bookings ${hotBooking.isBalanced ? 'add up exactly' : 'DO NOT ADD UP'}.`,
);
