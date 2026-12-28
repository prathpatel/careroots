import { randomUUID } from "node:crypto"
import { db } from "../lib/prisma"

async function check() {
  const client = db()
  try {
    const [role] = await client.$queryRaw<
      Array<{
        login: string
        access: boolean
        ddl: boolean
        alter_staff: boolean
        alter_audit: boolean
        api_access: boolean
      }>
    >`
   SELECT current_user::text AS login,
     has_schema_privilege(current_user,'care','USAGE') AS access,
     has_schema_privilege(current_user,'care','CREATE') AS ddl,
     has_table_privilege(current_user,'care.users','UPDATE,INSERT,DELETE') AS alter_staff,
     has_table_privilege(current_user,'care.audit_logs','UPDATE,DELETE') AS alter_audit,
     EXISTS (SELECT 1 FROM pg_roles WHERE rolname IN ('authenticated','anon','service_role')
       AND has_schema_privilege(oid,'care','USAGE')) AS api_access`
    console.log(role)
    if (
      role.login !== "careroots_app" ||
      !role.access ||
      role.ddl ||
      role.alter_staff ||
      role.alter_audit ||
      role.api_access
    )
      throw Error("Unexpected runtime grants")
    const [tables, cities, specialties, packages] = await Promise.all([
      client.$queryRaw<
        Array<{ count: number }>
      >`SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema='care' AND table_type='BASE TABLE' AND table_name <> '_prisma_migrations'`,
      client.city.count(),
      client.specialty.count(),
      client.servicePackage.count(),
    ])
    console.log({ tables: tables[0].count, cities, specialties, packages })
    if (tables[0].count !== 22 || !cities || !specialties || !packages)
      throw Error("Missing tables or directory data")
    const key = "verify-" + randomUUID()
    const rollback = new Error("verification rollback")
    try {
      await client.$transaction(async (tx) => {
        await tx.limit.create({ data: { key, count: 1, expires: new Date(Date.now() + 60000) } })
        await tx.limit.findUniqueOrThrow({ where: { key } })
        throw rollback
      })
    } catch (e) {
      if (e !== rollback) throw e
    }
    if (await client.limit.findUnique({ where: { key } })) throw Error("Rollback did not complete")
    console.log("Read/write transaction rolled back successfully.")
  } finally {
    await client.$disconnect()
  }
}
check().catch((e) => {
  console.error(
    e.code ?? e.name,
    String(e.message)
      .replace(/postgres(ql)?:\/\/\S+/g, "[hidden]")
      .slice(-500),
  )
  process.exitCode = 1
})
