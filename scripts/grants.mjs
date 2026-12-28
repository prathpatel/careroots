import { Client } from "pg"
const url = process.env.DIRECT_URL
if (!url || new URL(url).searchParams.get("schema") !== "care")
  throw Error("Set DIRECT_URL with schema=care")
const target = new URL(url)
if (
  !["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) &&
  target.searchParams.get("sslmode") !== "verify-full"
)
  throw Error("Require sslmode=verify-full for remote connections")
const client = new Client({ connectionString: url })
await client.connect()
try {
  const result = await client.query(
    "SELECT rolsuper,rolcreaterole,rolcreatedb,rolbypassrls FROM pg_roles WHERE rolname='careroots_app'",
  )
  if (result.rowCount !== 1 || Object.values(result.rows[0]).some(Boolean))
    throw Error("Create a dedicated, unprivileged careroots_app login first.")
  await client.query(`
    BEGIN;
    GRANT USAGE ON SCHEMA care TO careroots_app;
    GRANT SELECT ON care.cities,care.specialties,care.roles,care.users,care.staff_profiles,care.service_packages TO careroots_app;
    GRANT SELECT,INSERT ON care.audit_logs,care.enquiries,care.consents,care.case_history TO careroots_app;
    GRANT USAGE ON SEQUENCE care.audit_logs_id_seq TO careroots_app;
    GRANT SELECT,INSERT,UPDATE ON care.providers,care.doctors,care.hospitals,care.provider_checks,
      care.patient_cases,care.notifications,care.website_content TO careroots_app;
    GRANT SELECT,INSERT,UPDATE,DELETE ON care.doctor_specialties,care.hospital_specialties,care.doctor_hospitals,
      care.sessions,care.limits TO careroots_app;
    COMMIT;
  `)
} finally {
  await client.end()
}
