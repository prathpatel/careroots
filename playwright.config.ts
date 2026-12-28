import { defineConfig } from "@playwright/test"
if (
  !process.env.CARE_TEST_PRODUCTION ||
  !process.env.DATABASE_URL?.startsWith("postgresql://careroots_app:") ||
  !process.env.DATABASE_URL.endsWith("@127.0.0.1:54330/careroots_test")
)
  throw Error("Run npm test to isolate the test databases.")
const baseURL = "http://127.0.0.1:3101"
const env = {
  DIRECT_URL: "",
  ENABLE_INTAKE: "false",
  NEXT_TELEMETRY_DISABLED: "1",
  RESEND_API_KEY: "",
  SITE_URL: "",
}
export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 60000,
  expect: { timeout: 12000 },
  use: { baseURL, launchOptions: { executablePath: process.env.CHROMIUM_BIN } },
  webServer: [
    { command: "npm run dev -- -p 3101", url: baseURL, env: { ...env, CARE_E2E: "1" } },
    {
      command: "npm run start -- -p 3102",
      url: "http://127.0.0.1:3102",
      env: { ...env, DATABASE_URL: process.env.CARE_TEST_PRODUCTION },
    },
  ],
})
