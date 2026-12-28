import { db, preview } from "./db"
export function emailReady() {
  return !preview && !!(process.env.RESEND_API_KEY && process.env.NOTIFY_FROM && process.env.NOTIFY_TO)
}
// Never send enquiry details to the email provider.
export async function notify(reference: string) {
  if (!emailReady()) return
  const claim = await db().notification.updateMany({
    where: { reference, state: { in: ["failed", "queued"] } },
    data: { state: "sending", attempts: { increment: 1 } },
  })
  if (!claim.count) return
  let sent = false
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: "Bearer " + process.env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": "enquiry-" + reference,
      },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM,
        to: [process.env.NOTIFY_TO],
        subject: "New CareRoots enquiry",
        text: "A new request is waiting. Sign in to your CareRoots staff dashboard to review it.",
      }),
    })
    sent = response.ok
  } catch {
    /* Staff can retry a failed alert from the inbox. */
  }
  await db().notification.update({ where: { reference }, data: { state: sent ? "sent" : "failed" } })
}
