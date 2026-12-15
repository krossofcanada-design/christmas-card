import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  timeout: 60000,
  updateSnapshots: 'none',
  snapshotPathTemplate: '{testDir}/references/{platform}/{arg}{ext}',
  expect: { timeout: 15000, toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.001 } },
  use: {
    baseURL: 'http://127.0.0.1:4179',
    channel: 'chrome',
    viewport: { width: 1024, height: 800 },
    deviceScaleFactor: 1,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4179 --strictPort',
    url: 'http://127.0.0.1:4179',
  },
})
