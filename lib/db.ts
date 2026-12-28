import { cache } from "react"
import type { Prisma } from "../generated/prisma/client"
import { db } from "./prisma"
import { indiaDate, specialties, type DirectoryData, type Entry, type Provider } from "./model"
import samples from "./examples"
import { sitePreview } from "./site"
export { db }
export const preview = process.env.NODE_ENV !== "production"
export const intakeOpen =
  preview ||
  (!sitePreview &&
    process.env.ENABLE_INTAKE === "true" &&
    !!process.env.SITE_URL?.startsWith("https://"))
export const whatsapp = /^\d{8,15}$/.test(process.env.WHATSAPP_NUMBER || "")
  ? "https://wa.me/" + process.env.WHATSAPP_NUMBER
  : ""
export const contactEmail = process.env.CONTACT_EMAIL || ""
export const dateOnly = (v: Date | null) => v?.toISOString().slice(0, 10) ?? ""
export const dbDate = (v: string) => (v ? new Date(v + "T00:00:00Z") : null)

export async function allowed(key: string, max: number, ms: number) {
  // A single upsert serializes concurrent requests to this bucket across replicas.
  const [bucket] = await db().$queryRaw<{ count: number }[]>`
    INSERT INTO care.limits AS bucket ("key", "count", "expires")
    VALUES (${key},1,NOW()+${ms}::integer * interval '1 millisecond')
    ON CONFLICT ("key") DO UPDATE SET
      "count"=CASE WHEN bucket.expires<=NOW() THEN 1 ELSE bucket.count+1 END,
      "expires"=CASE WHEN bucket.expires<=NOW() THEN EXCLUDED.expires ELSE bucket.expires END
    RETURNING "count"`
  if (Math.random() < 0.02) await db().limit.deleteMany({ where: { expires: { lte: new Date() } } })
  return bucket.count <= max
}
export async function audit(
  actor: string,
  event: string,
  subject = "",
  tx: Prisma.TransactionClient = db(),
) {
  await tx.audit.create({ data: { actor, event, subject } })
}
export async function entries(onlyPublished = false): Promise<Entry[]> {
  const today = dbDate(indiaDate())!
  const rows = await db().provider.findMany({
    where: onlyPublished
      ? {
          status: "published",
          verification: {
            checked: { lte: today },
            expires: { gte: today },
            registration: { not: "" },
            source: { not: "" },
            reviewer: { not: null },
          },
        }
      : undefined,
    include: {
      doctor: {
        include: {
          services: true,
          affiliations: { select: { hospitalId: true } },
        },
      },
      hospital: { include: { services: true } },
      verification: true,
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  })
  // Resolve IDs only against this listing so a draft or expired hospital cannot leak through a doctor.
  const hospitals = new Map(rows.filter((p) => p.hospital).map((p) => [p.id, p]))
  return rows.map(({ doctor, hospital, verification, ...p }) => {
    const affiliation = hospitals.get(doctor?.affiliations[0]?.hospitalId ?? "")
    return {
      ...p,
      services: (doctor?.services ?? hospital?.services ?? []).map((s) => s.slug),
      qualification: doctor?.qualification ?? hospital?.facilities ?? "",
      affiliation: affiliation?.name ?? doctor?.externalAffiliation ?? "",
      hospitalId: affiliation?.id,
      registration: verification?.registration ?? "",
      source: verification?.source ?? "",
      checked: dateOnly(verification?.checked ?? null),
      expires: dateOnly(verification?.expires ?? null),
      sample: false,
    }
  })
}

export const directory = cache(async (): Promise<DirectoryData> => {
  const providers: Provider[] = (await entries(true)).map(({ status, ...p }) => p)
  if (preview) providers.push(...samples)
  return {
    providers,
    services: specialties.filter((s) => providers.some((p) => p.services.includes(s.slug))),
    locations: [...new Set(providers.map((p) => p.city))].sort(),
  }
})
