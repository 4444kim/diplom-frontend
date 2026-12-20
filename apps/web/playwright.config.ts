import { defineConfig, devices } from '@playwright/test'

const port = process.env.DSS_E2E_WEB_PORT ?? '5276'
export default defineConfig({
  testDir: './tests/e2e',
  outputDir: `test-results/${port}`,
  workers: 2,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npx vite${process.env.DSS_E2E_PREVIEW === 'true' ? ' preview' : ''} --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
  },
})
