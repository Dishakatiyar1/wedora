import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3101";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "public.spec.ts",
  timeout: 60_000,
  fullyParallel: true,
  workers: 2,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "tablet", use: { ...devices["iPad (gen 7)"], defaultBrowserType: "chromium" } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3101",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      WEDORA_E2E: "1",
      DATABASE_URL: "postgresql://e2e:e2e@127.0.0.1:1/wedora_test",
      DIRECT_URL: "postgresql://e2e:e2e@127.0.0.1:1/wedora_test",
      BETTER_AUTH_SECRET: "local-e2e-only-secret-not-for-production",
      BETTER_AUTH_URL: baseURL,
      APP_URL: baseURL,
      EMAIL_PROVIDER: "disabled",
    },
  },
});
