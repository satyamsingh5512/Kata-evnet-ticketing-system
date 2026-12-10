// Runs a local Postgres for development without Docker. Data persists in backend/.pgdata.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const dataDir = join(import.meta.dirname, '..', '.pgdata');
const isFirstRun = !existsSync(dataDir);

const postgres = new EmbeddedPostgres({
  databaseDir: dataDir,
  port: 5433,
  user: 'postgres',
  password: 'postgres',
  persistent: true,
});

if (isFirstRun) await postgres.initialise();
await postgres.start();
if (isFirstRun) await postgres.createDatabase('tickets');

console.log('Postgres running at postgresql://postgres:postgres@localhost:5433/tickets (Ctrl+C to stop)');

const stop = async () => {
  await postgres.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
