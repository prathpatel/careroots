import { randomBytes, scryptSync } from "node:crypto"
import { Secret, TOTP } from "otpauth"
import { readFileSync } from "node:fs"
import { config } from "dotenv"
import { protectSeed } from "../lib/otp"
import { connect } from "../lib/prisma"

async function provision() {
  const [username, role, mode = "preview"] = process.argv.slice(2)
  if (
    !/^[a-z][a-z0-9-]{2,30}$/.test(username || "") ||
    !["admin", "coordinator"].includes(role) ||
    !["preview", "production"].includes(mode)
  ) {
    throw new Error("Usage: npm run staff:add -- username admin|coordinator [preview|production]")
  }
  if (mode === "preview" && !process.env.CARE_E2E) {
    const { owner, otp } = JSON.parse(readFileSync(".data/local/bootstrap.json", "utf8"))
    process.env.DIRECT_URL =
      "postgresql://care_owner:" + owner + "@127.0.0.1:54329/careroots?schema=care"
    process.env.STAFF_ENCRYPTION_KEY = otp
  } else if (mode === "production") {
    config({ path: ".data/migration.env", quiet: true })
    config({ path: ".env.production.local", quiet: true })
  }
  const db = connect(process.env.DIRECT_URL)
  const password = randomBytes(20).toString("base64url")
  const salt = randomBytes(16).toString("hex")
  const passwordHash = scryptSync(password, salt, 64).toString("hex")
  const otp = new TOTP({ issuer: "CareRoots", label: username, secret: new Secret({ size: 20 }) })
  const otpEncrypted = protectSeed(username, otp.secret.base32)
  try {
    await db.$transaction(async (tx) => {
      await tx.user.create({
        data: { username, salt, passwordHash, otpEncrypted, staff: { create: { role } } },
      })
      await tx.audit.create({
        data: { actor: "provisioning", event: "created " + role, subject: username },
      })
    })
  } catch {
    throw Error("Could not create staff account. Check the database and ensure the username is unused.")
  } finally {
    await db.$disconnect()
  }
  console.log("Save the password and enrol the authenticator key privately. Both are shown once.")
  console.log("Password:", password)
  console.log("Authenticator key:", otp.secret.base32)
}
provision().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
