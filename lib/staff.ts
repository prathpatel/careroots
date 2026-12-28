import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { TOTP } from "otpauth"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { allowed, audit, db, preview } from "./db"

type Account = {
  username: string
  role: "admin" | "coordinator"
  salt: string
  passwordHash: string
  secret: string
}
const folder = join(process.env.DATA_DIR || ".data", preview ? "staff-preview" : "staff-production")
export function usernames() {
  return existsSync(folder)
    ? readdirSync(folder)
        .filter((f) => /^[a-z][a-z0-9-]{2,30}\.json$/.test(f))
        .map((f) => f.slice(0, -5))
    : []
}
function account(name: string): Account | undefined {
  if (usernames().includes(name)) return JSON.parse(readFileSync(join(folder, name + ".json"), "utf8"))
}
const sessionKey = preview ? "care-preview" : "__Host-care-staff"
function digest(value: string) {
  return createHash("sha256").update(value).digest("hex")
}
export async function staff() {
  const session = (await cookies()).get(sessionKey)?.value
  if (!session) return
  const row = db()
    .prepare("SELECT actor FROM sessions WHERE digest=? AND expires>?")
    .get(digest(session), Date.now())
  const user = row && account(String(row.actor))
  if (user) return { username: user.username, admin: user.role === "admin" }
}
export async function requireStaff(admin = false) {
  const user = await staff()
  if (!user || (admin && !user.admin)) redirect("/admin")
  return user
}
export async function signIn(username: string, password: string, code: string) {
  if (!allowed("login", 40, 60000) || !allowed("login-" + digest(username), 6, 300000)) return false
  const user = account(username)
  const actual = scryptSync(password, user?.salt || "missing", 64)
  const token = user ? new TOTP({ secret: user.secret }).validate({ token: code, window: 1 }) : null
  if (
    !user ||
    !timingSafeEqual(actual, Buffer.from(user.passwordHash, "hex")) ||
    token === null ||
    !allowed("otp-" + digest(username + "-" + code), 1, 100000)
  ) {
    audit("anonymous", "staff login failed")
    return false
  }
  const session = randomBytes(32).toString("hex")
  const maxAge = 30 * 60
  db().prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now())
  db()
    .prepare("INSERT INTO sessions VALUES(?,?,?)")
    .run(digest(session), username, Date.now() + maxAge * 1000)
  ;(await cookies()).set(sessionKey, session, {
    secure: !preview,
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge,
  })
  audit(username, "signed in")
  return true
}
export async function signOut() {
  const jar = await cookies()
  const session = jar.get(sessionKey)?.value
  const user = await staff()
  if (session) db().prepare("DELETE FROM sessions WHERE digest=?").run(digest(session))
  jar.delete(sessionKey)
  if (user) audit(user.username, "signed out")
}
