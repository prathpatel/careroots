// Standalone development/test cluster. Never connects to a supplied database URL.
import { execFileSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { existsSync, mkdirSync, unlinkSync, readFileSync, writeFileSync } from "node:fs"
import { resolve, join } from "node:path"
import { pathToFileURL } from "node:url"
import { Client } from "pg"

const bins = process.env.PG_BIN || execFileSync("pg_config", ["--bindir"], { encoding: "utf8" }).trim()
const secret = () => randomBytes(32).toString("hex")
export function cluster(folder, port) {
  const data = join(folder, "postgres")
  const key = join(folder, "bootstrap.json")
  const ctl = (...args) =>
    execFileSync(join(bins, "pg_ctl"), ["-D", data, ...args], { stdio: "inherit" })
  function start() {
    mkdirSync(folder, { recursive: true, mode: 0o700 })
    if (!existsSync(key))
      writeFileSync(key, JSON.stringify({ owner: secret(), app: secret(), otp: secret() }), {
        flag: "wx",
        mode: 0o600,
      })
    const keys = JSON.parse(readFileSync(key, "utf8"))
    if (!existsSync(join(data, "PG_VERSION"))) {
      const pwfile = join(folder, "init-" + secret())
      writeFileSync(pwfile, keys.owner + "\n", { flag: "wx", mode: 0o600 })
      try {
        execFileSync(
          join(bins, "initdb"),
          [
            "-D",
            data,
            "--username=care_owner",
            "--pwfile=" + pwfile,
            "--auth=scram-sha-256",
            "--encoding=UTF8",
            "--locale=C",
          ],
          { stdio: "inherit" },
        )
      } finally {
        unlinkSync(pwfile)
      }
    }
    if (!existsSync(join(data, "postmaster.pid")))
      ctl(
        "-l",
        join(folder, "postgres.log"),
        "-o",
        "-h 127.0.0.1 -p " + port + " -c unix_socket_directories=''",
        "-w",
        "start",
      )
    const endpoint = "@127.0.0.1:" + port + "/"
    return async function database(name) {
      if (!/^careroots(_test|_production_test)?$/.test(name)) throw Error("Invalid local database name")
      const admin = "postgresql://care_owner:" + keys.owner + endpoint
      const client = new Client({ connectionString: admin + "postgres" })
      await client.connect()
      try {
        if (!(await client.query("SELECT 1 FROM pg_roles WHERE rolname='careroots_app'")).rowCount) {
          await client.query("CREATE ROLE careroots_app LOGIN PASSWORD '" + keys.app + "'")
        }
        if (!(await client.query("SELECT 1 FROM pg_database WHERE datname=$1", [name])).rowCount) {
          await client.query("CREATE DATABASE " + name)
        }
      } finally {
        await client.end()
      }
      const env = {
        DIRECT_URL: admin + name + "?schema=care",
        DATABASE_URL: "postgresql://careroots_app:" + keys.app + endpoint + name,
        STAFF_ENCRYPTION_KEY: keys.otp,
      }
      execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
        env: { ...process.env, ...env },
        stdio: "inherit",
      })
      execFileSync(process.execPath, ["scripts/grants.mjs"], {
        env: { ...process.env, ...env },
        stdio: "inherit",
      })
      return env
    }
  }
  return { start, stop: () => ctl("-m", "fast", "-w", "stop") }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const instance = cluster(resolve(".data/local"), 54329)
  if (process.argv[2] === "stop") instance.stop()
  else {
    const setup = instance.start()
    const { DATABASE_URL, STAFF_ENCRYPTION_KEY } = await setup("careroots")
    const file = ".env.development.local"
    const contents =
      "DATABASE_URL=" + DATABASE_URL + "\nSTAFF_ENCRYPTION_KEY=" + STAFF_ENCRYPTION_KEY + "\n"
    if (!existsSync(file)) writeFileSync(file, contents, { flag: "wx", mode: 0o600 })
    else if (readFileSync(file, "utf8") !== contents)
      throw Error(
        "Existing development configuration retained. Check " +
          file +
          " before using the local database.",
      )
    console.log("CareRoots development database is ready on 127.0.0.1:54329.")
  }
}
