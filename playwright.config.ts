import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

// These tests use the finished, built pages in a real browser. The faster tests beside the code run with Vitest.
const PORT = 5186; // not the development server's port, so both can run at once

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts', // a name Vitest doesn't pick up
  fullyParallel: true,
  workers: 4,
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome', // the Chrome that is already installed
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run build && npm start',
    url: `http://localhost:${PORT}`,
    // A folder that is never made, so these tests always see the first words, and never a school's own.
    env: { PORT: String(PORT), SAVED_FOLDER: join(tmpdir(), 'our-classroom-never-saved') },
  },
});
