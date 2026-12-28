import { createHash, randomBytes } from "node:crypto"
import { after } from "next/server"
import { allowed, audit, db, dbDate, directory, intakeOpen, preview } from "@/lib/db"
import { formSchema } from "@/lib/enquiry"
import { consentText } from "@/lib/model"
import { emailReady, notify } from "@/lib/notify"

function reply(status: number, data: Record<string, string>) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } })
}
export async function POST(req: Request) {
  const origin = req.headers.get("origin")
  const host = req.headers.get("host")
  const local = !!host && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && origin === "http://" + host
  if (!origin || (preview ? !local : origin !== process.env.SITE_URL))
    return reply(403, { error: "Submit from the CareRoots visit page." })
  if (!intakeOpen) return reply(503, { error: "Online enquiries are currently closed." })
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return reply(415, { error: "Expected JSON." })
  const size = Number(req.headers.get("content-length"))
  if (!size || size > 8192) return reply(413, { error: "Invalid request size." })
  // Use a proxy IP only when our own edge is configured to replace it.
  const client = process.env.TRUST_PROXY === "true" ? req.headers.get("x-real-ip") : "local"
  const key = createHash("sha256")
    .update(client || "shared")
    .digest("hex")
  if (!(await allowed("intake-" + key, 20, 60_000)))
    return reply(429, { error: "Too many attempts. Wait a minute and try again." })
  const result = formSchema.safeParse(await req.json().catch(() => null))
  if (!result.success) {
    const issue = result.error.issues[0]
    return reply(422, {
      error:
        issue.path[0] === "phone"
          ? "Check your phone number and dialling code."
          : "Please check all required details and consent.",
    })
  }
  const { requestId, website, consent, consentVersion, ...fields } = result.data
  const { providers, services, locations } = await directory()
  const provider = providers.find((p) => p.id === fields.provider)
  if (
    (fields.city && !locations.includes(fields.city)) ||
    (fields.service && !services.some((s) => s.slug === fields.service)) ||
    (fields.provider &&
      (!provider || provider.city !== fields.city || !provider.services.includes(fields.service)))
  ) {
    return reply(422, {
      error: "The selected service, city or provider is unavailable. Please choose again.",
    })
  }
  const { provider: providerKey, city, service, arrival, ...contact } = fields
  const reference = "CR-" + randomBytes(6).toString("hex").toUpperCase()
  const requestDigest = createHash("sha256")
    .update(JSON.stringify({ fields, consentVersion }))
    .digest("hex")
  const prior = await db().$transaction(async (tx) => {
    // PostgreSQL resolves concurrent submissions on the unique request ID.
    const inserted = await tx.enquiry.createMany({
      data: [
        {
          ...contact,
          reference,
          requestId,
          requestDigest,
          arrival: dbDate(arrival),
          city: city || null,
          service: service || null,
          providerId: provider && !provider.sample ? providerKey : null,
          providerName: provider?.name ?? "",
        },
      ],
      skipDuplicates: true,
    })
    if (!inserted.count)
      return tx.enquiry.findUniqueOrThrow({
        where: { requestId },
        select: { reference: true, requestDigest: true },
      })
    await tx.consent.create({
      data: { reference, accepted: consent, version: consentVersion, text: consentText },
    })
    await tx.patientCase.create({
      data: { reference, history: { create: { version: 1, status: "New" } } },
    })
    await tx.notification.create({ data: { reference, state: emailReady() ? "queued" : "disabled" } })
    await audit("public", "enquiry received", reference, tx)
  })
  if (prior)
    return prior.requestDigest === requestDigest
      ? reply(200, { reference: prior.reference })
      : reply(409, { error: "A different request has already been saved. Please start a new enquiry." })
  if (emailReady()) after(() => notify(reference))
  return reply(201, { reference })
}
