// Measures two suspected hot spots on the large dataset:
//  1. Paging through search results on a cold cache: does every page pay for the count again?
//  2. Logins under load: does password hashing stall other requests on the same process?
// Needs a build first: npm run build -w backend && node scripts/benchmark-hotspots.js
import { JwtService } from '@nestjs/jwt';
import autocannon from 'autocannon';
import bcrypt from 'bcryptjs';
import { BENCH_JWT_SECRET, BENCH_PORT, startApi } from './bench-api-server.js';
import { startBenchDatabase } from './bench-database.js';

const EVENTS = Number(process.env.EVENTS ?? 200_000);
const PAGES = 10;
const base = `http://localhost:${BENCH_PORT}`;

async function timePaging(token, query) {
  const timings = [];
  for (let page = 1; page <= PAGES; page++) {
    const started = performance.now();
    const response = await fetch(`${base}/api/events/search?${query}&page=${page}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error(`page ${page}: ${response.status}`);
    await response.json();
    timings.push(performance.now() - started);
  }
  return { first: timings[0], rest: timings.slice(1).reduce((sum, ms) => sum + ms, 0) / (PAGES - 1) };
}

function run(options) {
  return autocannon({ duration: 10, ...options });
}

async function listLatencyWhileLoggingIn(token, password) {
  const listOptions = {
    url: `${base}/api/events`,
    connections: 20,
    headers: { authorization: `Bearer ${token}` },
  };
  const alone = await run(listOptions);
  const [withLogins, logins] = await Promise.all([
    run(listOptions),
    run({
      url: `${base}/api/auth/login`,
      connections: 10,
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'bench-login@bench.test', password }),
    }),
  ]);
  if (logins.non2xx > 0) throw new Error(`${logins.non2xx} failed logins`);
  return { alone, withLogins, logins };
}

const database = await startBenchDatabase({ events: EVENTS, users: 20_000, bookings: EVENTS * 2.5 });
const password = 'bench-password';
const { rows } = await database.client.query(
  `INSERT INTO users (id, name, email, password_hash) VALUES (gen_random_uuid()::text, 'Bench', 'bench-login@bench.test', $1) RETURNING id`,
  [await bcrypt.hash(password, 10)],
);
const token = new JwtService({ secret: BENCH_JWT_SECRET }).sign({ sub: rows[0].id, role: 'USER' });

try {
  const api = await startApi({ EVENT_LIST_CACHE_TTL_MS: '30000' });
  try {
    console.log(`${EVENTS.toLocaleString('en')} events, cache on, one API process\n`);
    console.log(`| Paging ${PAGES} pages on a cold cache | Page 1 ms | Pages 2 to ${PAGES}, mean ms |`);
    console.log('|---|---:|---:|');
    for (const query of ['name=rock', 'category=THEATRE', 'venue=pune']) {
      const { first, rest } = await timePaging(token, query);
      console.log(`| search?${query} | ${first.toFixed(1)} | ${rest.toFixed(1)} |`);
    }

    const { alone, withLogins, logins } = await listLatencyWhileLoggingIn(token, password);
    console.log('\n| GET /api/events, 20 connections | req/s | p50 ms | p99 ms |');
    console.log('|---|---:|---:|---:|');
    console.log(`| Alone | ${alone.requests.average.toFixed(0)} | ${alone.latency.p50} | ${alone.latency.p99} |`);
    console.log(`| While 10 connections log in | ${withLogins.requests.average.toFixed(0)} | ${withLogins.latency.p50} | ${withLogins.latency.p99} |`);
    console.log(`\nLogins: ${logins.requests.average.toFixed(0)} per second, p99 ${logins.latency.p99} ms.`);
  } finally {
    api.kill();
  }
} finally {
  await database.stop();
}
