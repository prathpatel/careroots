import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"
function key() {
  const value = process.env.STAFF_ENCRYPTION_KEY
  if (!value || !/^[a-f0-9]{64}$/i.test(value))
    throw new Error("STAFF_ENCRYPTION_KEY must be a private 32-byte hex value.")
  return Buffer.from(value, "hex")
}
export function protectSeed(username: string, seed: string) {
  const nonce = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", key(), nonce)
  cipher.setAAD(Buffer.from(username))
  const data = Buffer.concat([cipher.update(seed, "utf8"), cipher.final()])
  return Buffer.concat([nonce, cipher.getAuthTag(), data]).toString("base64")
}
export function readSeed(username: string, value: string) {
  const data = Buffer.from(value, "base64")
  const cipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12))
  cipher.setAAD(Buffer.from(username))
  cipher.setAuthTag(data.subarray(12, 28))
  return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString("utf8")
}
