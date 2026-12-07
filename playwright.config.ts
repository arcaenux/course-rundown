import { defineConfig, devices } from "@playwright/test";

// End-to-end tests run against a production build: `npm run build` first.
const PORT = 3200;
// Set PLAYWRIGHT_CHANNEL=msedge (or chrome) to use an installed browser instead of
// Playwright's own build (`npx playwright install chromium`).
const channel = process.env.PLAYWRIGHT_CHANNEL || undefined;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
