import { defineConfig } from "@playwright/test";

try { process.loadEnvFile(".env"); } catch {}

// Runs against an already-running app (dev or `next start`):  E2E_BASE_URL=http://localhost:3100 npx playwright test
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  workers: 1,
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", viewport: { width: 1280, height: 900 } },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
