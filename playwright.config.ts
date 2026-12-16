import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Isolated watchlist so E2E runs never touch data/watchlist.json.
// Fresh per run; the dev servers below inherit it through the environment.
const watchlistFile =
  process.env['WATCHLIST_FILE_PATH'] ??
  join(mkdtempSync(join(tmpdir(), 'sarwa-e2e-')), 'watchlist.json');
process.env['WATCHLIST_FILE_PATH'] = watchlistFile;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI']
    ? [['list'], ['html', { open: 'never' }]]
    : 'list',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'pnpm exec nx serve api',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: false,
      timeout: 180_000,
      env: { WATCHLIST_FILE_PATH: watchlistFile },
    },
    {
      command: 'pnpm exec nx serve web',
      url: 'http://localhost:4200',
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
