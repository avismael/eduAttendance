import { defineConfig, devices } from "@playwright/test";

/**
 * Las pruebas corren contra el entorno levantado con docker compose
 * (http://localhost:3000) y los datos del seed. No lo levantan ellas:
 * el estado tiene que estar listo antes.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    viewport: { width: 1342, height: 900 },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
