import { db, preview } from "./db"

export function emailReady() {
  return !preview && !!(process.env.RESEND_API_KEY && process.env.NOTIFY_FROM && process.env.NOTIFY_TO)
}
// Only notify staff about queue activity. Never pass the visitor's details to email.
export async function notify(reference: string) {
  if (!emailReady()) return
  const claim = db()
    .prepare(
      "UPDATE notifications SET state='sending',attempts=attempts+1 WHERE reference=? AND state IN ('queued','failed')",
    )
    .run(reference)
  if (!claim.changes) return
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
    /* The inbox remains available when email delivery fails. */
  }
  db()
    .prepare("UPDATE notifications SET state=? WHERE reference=?")
    .run(sent ? "sent" : "failed", reference)
}
