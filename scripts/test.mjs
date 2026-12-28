import { cluster } from "./local-db.mjs"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawnSync } from "node:child_process"

const folder = mkdtempSync(join(tmpdir(), "careroots-"))
const instance = cluster(folder, 54330)
const setup = instance.start()
try {
  const preview = await setup("careroots_test")
  const production = await setup("careroots_production_test")
  const result = spawnSync(
    process.execPath,
    ["node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(2)],
    {
      env: { ...process.env, ...preview, CARE_TEST_PRODUCTION: production.DATABASE_URL },
      stdio: "inherit",
    },
  )
  process.exitCode = result.status ?? 1
} finally {
  instance.stop()
  rmSync(folder, { recursive: true })
}
