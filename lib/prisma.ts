import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/prisma/client"

export function connect(connectionString: string | undefined) {
  if (!connectionString) throw new Error("Missing PostgreSQL URL. Run npm run db:local for development.")
  const url = new URL(connectionString)
  if (!["postgresql:", "postgres:"].includes(url.protocol)) throw new Error("Expected a PostgreSQL URL.")
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
    url.searchParams.get("sslmode") !== "verify-full"
  ) {
    throw new Error("Remote database connections require sslmode=verify-full.")
  }
  const adapter = new PrismaPg(
    { connectionString, max: 4, connectionTimeoutMillis: 10000, idleTimeoutMillis: 15000 },
    { schema: "care" },
  )
  return new PrismaClient({ adapter })
}
const runtime = globalThis as typeof globalThis & { carePrisma?: PrismaClient }
export function db() {
  return (runtime.carePrisma ??= connect(process.env.DATABASE_URL))
}
