import { defineConfig } from '@playwright/test'

const PORT = Number(process.env.PORT || 3101)
const BASE = process.env.E2E_URL || `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: BASE,
    viewport: { width: 1440, height: 900 },
  },
  webServer: process.env.E2E_URL
    ? undefined
    : {
        command: `npx next start -p ${PORT}`,
        url: `${BASE}/en`,
        reuseExistingServer: true,
        timeout: 60_000,
      },
})
