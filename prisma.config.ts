import { defineConfig } from "prisma/config"
import { resolve } from "node:path"
// Prisma's migration engine uses different SSL parameters from node-postgres.
function migrationUrl() {
  if (!process.env.DIRECT_URL) return undefined
  const url = new URL(process.env.DIRECT_URL)
  if (url.searchParams.get("schema") !== "care" || url.port === "6543")
    throw new Error("Use a session or direct migration URL with schema=care.")
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
    if (url.searchParams.get("sslmode") !== "verify-full")
      throw new Error("Use sslmode=verify-full for remote migration.")
    const ca = url.searchParams.get("sslrootcert")
    if (ca) url.searchParams.set("sslcert", resolve(ca))
    url.searchParams.delete("sslrootcert")
    url.searchParams.set("sslmode", "require")
    url.searchParams.set("sslaccept", "strict")
  }
  return url.href
}
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: migrationUrl() },
})
