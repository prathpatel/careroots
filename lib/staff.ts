import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { TOTP } from "otpauth"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { allowed, audit, db, preview } from "./db"
import { readSeed } from "./otp"

export async function usernames() {
  const accounts = await db().staffProfile.findMany({
    where: { user: { active: true } },
    select: { username: true },
    orderBy: { username: "asc" },
  })
  return accounts.map((a) => a.username)
}
const sessionKey = preview ? "care-preview" : "__Host-care-staff"
function digest(value: string) {
  return createHash("sha256").update(value).digest("hex")
}
export async function staff() {
  const session = (await cookies()).get(sessionKey)?.value
  if (!session) return
  const row = await db().session.findFirst({
    where: { digest: digest(session), expires: { gt: new Date() }, user: { active: true } },
    select: { actor: true, user: { select: { staff: { select: { role: true } } } } },
  })
  if (row?.user.staff) return { username: row.actor, admin: row.user.staff.role === "admin" }
}
export async function requireStaff(admin = false) {
  const user = await staff()
  if (!user || (admin && !user.admin)) redirect("/admin")
  return user
}
export async function signIn(username: string, password: string, code: string) {
  if (!(await allowed("login", 40, 60000)) || !(await allowed("login-" + digest(username), 6, 300000)))
    return false
  const user = await db().user.findFirst({ where: { username, active: true, staff: { isNot: null } } })
  const actual = scryptSync(password, user?.salt || "missing", 64)
  if (
    !user ||
    !timingSafeEqual(actual, Buffer.from(user.passwordHash, "hex")) ||
    new TOTP({ secret: readSeed(username, user.otpEncrypted) }).validate({ token: code, window: 1 }) ===
      null ||
    !(await allowed("otp-" + digest(username + "-" + code), 1, 100000))
  ) {
    await audit("anonymous", "staff login failed")
    return false
  }
  const session = randomBytes(32).toString("hex")
  const maxAge = 1800
  await db().$transaction(async (tx) => {
    await tx.session.deleteMany({ where: { expires: { lte: new Date() } } })
    await tx.session.create({
      data: { digest: digest(session), actor: username, expires: new Date(Date.now() + maxAge * 1000) },
    })
    await audit(username, "signed in", "", tx)
  })
  const jar = await cookies()
  jar.set(sessionKey, session, {
    secure: !preview,
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge,
  })
  return true
}
export async function signOut() {
  const jar = await cookies()
  const session = jar.get(sessionKey)?.value
  const user = await staff()
  if (session) await db().session.deleteMany({ where: { digest: digest(session) } })
  jar.delete(sessionKey)
  if (user) await audit(user.username, "signed out")
}
