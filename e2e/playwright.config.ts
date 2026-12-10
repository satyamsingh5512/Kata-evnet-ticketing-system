import { defineConfig, devices } from '@playwright/test';

// Runs against the real stack: the API must be running on :3000 with the admin seeded
// (see README). Playwright starts the frontend dev server itself if it is not up.
export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev -w frontend',
    cwd: '..',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
