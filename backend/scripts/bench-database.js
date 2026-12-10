// Shared by the benchmark scripts: a throwaway Postgres with the real migrations and a large dataset.
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';

const PORT = 55434;
export const BENCH_DATABASE_URL = `postgresql://postgres:postgres@localhost:${PORT}/bench`;
const dataDir = join(import.meta.dirname, '..', '.pgdata-bench');

export async function startBenchDatabase({ events, users, bookings }) {
  rmSync(dataDir, { recursive: true, force: true });
  const postgres = new EmbeddedPostgres({
    databaseDir: dataDir,
    port: PORT,
    user: 'postgres',
    password: 'postgres',
    persistent: false,
    onLog: () => {},
  });
  await postgres.initialise();
  await postgres.start();
  await postgres.createDatabase('bench');
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: BENCH_DATABASE_URL },
    stdio: 'pipe',
  });

  const client = new pg.Client({ connectionString: BENCH_DATABASE_URL });
  await client.connect();
  console.error(`Loading ${events} events, ${users} users and ${bookings} bookings...`);
  await loadData(client, { events, users, bookings });

  return {
    client,
    async stop() {
      await client.end();
      await postgres.stop();
      rmSync(dataDir, { recursive: true, force: true });
    },
  };
}

async function loadData(client, { events, users, bookings }) {
  const words = ['Rock', 'Jazz', 'Indie', 'Comedy', 'Startup', 'Cricket', 'Football', 'Shakespeare', 'Opera', 'Poetry', 'Tech', 'Design'];
  const cities = ['Pune', 'Mumbai', 'Delhi', 'Bengaluru', 'Chennai', 'Kolkata', 'Hyderabad', 'Jaipur'];
  await client.query(`
    INSERT INTO users (id, name, email, password_hash)
    SELECT gen_random_uuid()::text, 'User ' || i, 'user' || i || '@bench.test', 'x'
    FROM generate_series(1, ${users}) AS i`);
  // Start times spread evenly over two years, half in the past and half upcoming.
  await client.query(`
    INSERT INTO events (id, code, name, venue, category, starts_at, price_in_cents, seats_available, updated_at)
    SELECT gen_random_uuid()::text,
           'B-' || i,
           (ARRAY[${words.map((w) => `'${w}'`)}])[1 + i % ${words.length}] || ' Night ' || i,
           'Hall ' || (i % 300) || ', ' || (ARRAY[${cities.map((c) => `'${c}'`)}])[1 + i % ${cities.length}],
           (ARRAY['CONCERT','CONFERENCE','SPORTS','THEATRE'])[1 + i % 4]::"EventCategory",
           now() - interval '365 days' + (i * interval '1 minute') * (730 * 24 * 60 / ${events}),
           (i * 7919) % 500000,
           i % 500,
           now()
    FROM generate_series(1, ${events}) AS i`);
  await client.query(`
    INSERT INTO bookings (id, user_id, event_id, tickets, total_in_cents, status)
    SELECT gen_random_uuid()::text, u.id, e.id, 1 + b % 4, 1000,
           CASE WHEN b % 10 = 0 THEN 'CANCELLED' ELSE 'CONFIRMED' END::"BookingStatus"
    FROM generate_series(1, ${bookings}) AS b
    JOIN (SELECT id, row_number() OVER () AS n FROM users) u ON u.n = 1 + b % ${users}
    JOIN (SELECT id, row_number() OVER () AS n FROM events) e ON e.n = 1 + (b * 31) % ${events}`);
  await client.query('ANALYZE');
}
