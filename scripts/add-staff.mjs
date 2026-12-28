import { randomBytes, scryptSync } from "node:crypto"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { Secret, TOTP } from "otpauth"
const [username, role, mode = "preview"] = process.argv.slice(2)
if (
  !/^[a-z][a-z0-9-]{2,30}$/.test(username || "") ||
  !["admin", "coordinator"].includes(role) ||
  !["production", "preview"].includes(mode)
) {
  console.error("Usage: npm run staff:add -- username admin|coordinator [preview|production]")
  process.exit(1)
}
const target = join(process.env.DATA_DIR || ".data", "staff-" + mode)
mkdirSync(target, { recursive: true, mode: 0o700 })
const password = randomBytes(20).toString("base64url")
const salt = randomBytes(16).toString("hex")
const passwordHash = scryptSync(password, salt, 64).toString("hex")
const otp = new TOTP({ issuer: "CareRoots", label: username, secret: new Secret({ size: 20 }) })
const config = { username, role, salt, passwordHash, secret: otp.secret.base32 }
writeFileSync(join(target, username + ".json"), JSON.stringify(config), { mode: 0o600, flag: "wx" })
console.log(
  "Save this password in a password manager. Enrol the TOTP key with your authenticator. Both are shown only once.",
)
console.log("Password:", password)
console.log("Authenticator key:", otp.secret.base32)
