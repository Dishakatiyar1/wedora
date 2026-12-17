import { defineConfig } from "@playwright/test";

const databaseUrl = process.env.WEDORA_TEST_DATABASE_URL;
if (!databaseUrl) throw new Error("Set WEDORA_TEST_DATABASE_URL to a disposable local PostgreSQL database ending in _test.");
const parsed = new URL(databaseUrl);
if (!["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname) || !parsed.pathname.endsWith("_test") || !["postgres:", "postgresql:"].includes(parsed.protocol)) {
  throw new Error("Integration tests require a loopback PostgreSQL database whose name ends in _test.");
}

const baseURL = "http://127.0.0.1:3102";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "integration.spec.ts",
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: "list",
  use: { baseURL, browserName: "chromium" },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3102",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      WEDORA_E2E: "1",
      DATABASE_URL: databaseUrl,
      DIRECT_URL: databaseUrl,
      BETTER_AUTH_SECRET: "local-integration-only-secret-not-for-production",
      BETTER_AUTH_URL: baseURL,
      APP_URL: baseURL,
      EMAIL_PROVIDER: "disabled",
    },
  },
});
