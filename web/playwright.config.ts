import { defineConfig, devices } from "@playwright/test";

// The API (and its database) must already be running on 127.0.0.1:8000.
// Playwright builds and starts the Next.js app itself, then runs the specs in e2e/.
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Port 3100 so the suite never talks to a dev server already on 3000.
    command: "npm run build && npm run start -- --port 3100",
    url: "http://localhost:3100",
    timeout: 180_000,
    env: { API_URL: "http://127.0.0.1:8000" },
  },
});
