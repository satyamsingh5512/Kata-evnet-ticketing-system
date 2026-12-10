// Starts the built API (dist/) against the benchmark database. Shared by the HTTP benchmarks.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { BENCH_DATABASE_URL } from './bench-database.js';

export const BENCH_PORT = 3100;
export const BENCH_JWT_SECRET = 'benchmark-secret';

export function startApi(extraEnv = {}) {
  const api = spawn('node', [join(import.meta.dirname, '..', 'dist', 'src', 'main.js')], {
    env: {
      ...process.env,
      DATABASE_URL: BENCH_DATABASE_URL,
      JWT_SECRET: BENCH_JWT_SECRET,
      PORT: String(BENCH_PORT),
      // The benchmark logs in hundreds of times from one address on purpose.
      AUTH_RATE_LIMIT_PER_MINUTE: '1000000',
      ...extraEnv,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return new Promise((resolve) => {
    api.stdout.on('data', (chunk) => {
      if (String(chunk).includes('API listening')) resolve(api);
    });
  });
}
