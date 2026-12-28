import { defineConfig } from "@playwright/test"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
const dir = (process.env.CARE_TEST_DIR ||= mkdtempSync(join(tmpdir(), "careroots-test-")))
const baseURL = "http://127.0.0.1:3101"
const env = {
  DATA_DIR: dir,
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
    { command: "npm run start -- -p 3102", url: "http://127.0.0.1:3102", env },
  ],
})
