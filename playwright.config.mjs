import { defineConfig } from '@playwright/test';

const localUrl = 'http://127.0.0.1:3100';
const baseURL = process.env.PEGASUS_TEST_URL ?? localUrl;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  // The first test also pays for `next dev` compiling the home page and the
  // events route cold; the intro itself reveals at ~5.7 s.
  timeout: 45_000,
  workers: 2,
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    launchOptions: process.env.PEGASUS_TEST_CHROMIUM ? { executablePath: process.env.PEGASUS_TEST_CHROMIUM } : undefined,
  },
  webServer: process.env.PEGASUS_TEST_URL ? undefined : {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3100',
    url: localUrl,
    reuseExistingServer: true,
    timeout: 90_000,
  },
});
