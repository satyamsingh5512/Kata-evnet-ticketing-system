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

async function load(path, token) {
  const result = await autocannon({
    url: `http://localhost:${PORT}${path}`,
    connections: CONNECTIONS,
    duration: DURATION_SECONDS,
    headers: { authorization: `Bearer ${token}` },
  });
  if (result.non2xx > 0) throw new Error(`${result.non2xx} non-2xx responses for ${path}`);
  return { requestsPerSecond: result.requests.average, p99: result.latency.p99 };
}

const database = await startBenchDatabase({ events: EVENTS, users: 20_000, bookings: EVENTS * 2.5 });
const { rows } = await database.client.query('SELECT id FROM users LIMIT 1');
const token = new JwtService({ secret: JWT_SECRET }).sign({ sub: rows[0].id, role: 'USER' });
const results = {};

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
