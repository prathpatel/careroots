import { createHash, randomBytes } from "node:crypto"
import { after } from "next/server"
import { allowed, atomic, audit, db, directory, intakeOpen, preview } from "@/lib/db"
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
  if (!allowed("intake-" + key, 20, 60_000))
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
  const { providers, services, locations } = directory()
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
  const details = JSON.stringify({ ...fields, providerName: provider?.name || "" })
  const reference = "CR-" + randomBytes(6).toString("hex").toUpperCase()
  const created = new Date().toISOString()
  const record = JSON.stringify({
    version: consentVersion,
    accepted: consent,
    text: consentText,
    at: created,
  })
  const prior = atomic(() => {
    const existing = db()
      .prepare("SELECT reference,details FROM enquiries WHERE requestId=?")
      .get(requestId)
    if (existing) return existing
    db()
      .prepare("INSERT INTO enquiries(reference,requestId,created,details,consent) VALUES(?,?,?,?,?)")
      .run(reference, requestId, created, details, record)
    db()
      .prepare("INSERT INTO notifications(reference,state) VALUES(?,?)")
      .run(reference, emailReady() ? "queued" : "disabled")
    audit("public", "enquiry received", reference)
  })
  if (prior)
    return prior.details === details
      ? reply(200, { reference: String(prior.reference) })
      : reply(409, { error: "A different request has already been saved. Please start a new enquiry." })
  if (emailReady()) after(() => notify(reference))
  return reply(201, { reference })
}
