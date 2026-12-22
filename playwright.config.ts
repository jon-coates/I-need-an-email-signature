import { defineConfig, devices } from '@playwright/test'

const PORT = 3100
const url = `http://localhost:${PORT}`

/** The dev server prints sign-in links, and the account tests read them from this file. */
export const SERVER_LOG = 'test-results/server.log'

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 4,
  retries: process.env.CI ? 1 : 0,
  outputDir: 'test-results/files',
  reporter: 'list',
  use: {
    baseURL: url,
    permissions: ['clipboard-read', 'clipboard-write'],
    // Analytics are declined everywhere except in their own tests.
    storageState: { cookies: [], origins: [{ origin: url, localStorage: [{ name: 'kr:analytics', value: 'no' }] }] },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: {
    command: `mkdir -p test-results && npx next dev -p ${PORT} > ${SERVER_LOG} 2>&1`,
    url,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: { NEXT_PUBLIC_SITE_URL: url, NEXT_PUBLIC_GTM_ID: 'GTM-TEST' },
  },
})
