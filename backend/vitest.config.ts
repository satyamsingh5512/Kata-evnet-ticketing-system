import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Matches the port and credentials started in test/global-setup.ts.
const TEST_DATABASE_URL = 'postgresql://postgres:postgres@localhost:55433/tickets_test';

export default defineConfig({
  // SWC instead of esbuild so decorator metadata is emitted and Nest can inject dependencies.
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    globals: true,
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
    globalSetup: ['test/global-setup.ts'],
    // All integration tests share one database, so files run one at a time.
    fileParallelism: false,
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: 'test-secret',
      // High enough that the auth tests never hit it; rate-limit.e2e-spec.ts lowers it.
      AUTH_RATE_LIMIT_PER_MINUTE: '1000',
      ASSISTANT_RATE_LIMIT_PER_MINUTE: '1000',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/main.ts', 'src/**/*.spec.ts'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
