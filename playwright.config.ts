import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:3211', channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3211',
    url: 'http://127.0.0.1:3211/api/health',
    reuseExistingServer: !process.env.CI,
    env: { DVLA_API_KEY: '', DVSA_API_KEY: '' },
  },
});
