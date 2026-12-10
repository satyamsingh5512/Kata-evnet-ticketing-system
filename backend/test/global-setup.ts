import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const PORT = 55433;
const DATABASE_NAME = 'tickets_test';
const dataDir = join(import.meta.dirname, '..', '.pgdata-test');

// A real Postgres for every test run, with no Docker needed. Booking concurrency
// relies on Postgres row locking, so an in-memory fake would prove nothing.
export default async function setup() {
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
  await postgres.createDatabase(DATABASE_NAME);

  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    cwd: join(import.meta.dirname, '..'),
    env: { ...process.env, DATABASE_URL: `postgresql://postgres:postgres@localhost:${PORT}/${DATABASE_NAME}` },
    stdio: 'pipe',
  });

  return async () => {
    await postgres.stop();
  };
}
