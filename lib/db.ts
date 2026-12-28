import { DatabaseSync } from "node:sqlite"
import { mkdirSync, chmodSync } from "node:fs"
import { join } from "node:path"
import { indiaDate, specialties, type DirectoryData, type Entry, type Provider } from "./model"
import samples from "./examples"

export const preview = process.env.NODE_ENV !== "production"
export const intakeOpen =
  preview || (process.env.ENABLE_INTAKE === "true" && !!process.env.SITE_URL?.startsWith("https://"))
export const whatsapp = /^\d{8,15}$/.test(process.env.WHATSAPP_NUMBER || "")
  ? "https://wa.me/" + process.env.WHATSAPP_NUMBER
  : ""
export const contactEmail = process.env.CONTACT_EMAIL || ""
let database: DatabaseSync | undefined
export function db() {
  if (database) return database
  const folder = process.env.DATA_DIR || join(process.cwd(), ".data")
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const file = join(folder, preview ? "preview.sqlite" : "care.sqlite")
  const connection = new DatabaseSync(file)
  chmodSync(file, 0o600)
  connection.exec(`
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS enquiries (
      reference TEXT PRIMARY KEY, requestId TEXT UNIQUE NOT NULL, created TEXT NOT NULL,
      details TEXT NOT NULL, consent TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'New',
      assigned TEXT NOT NULL DEFAULT '', nextAction TEXT NOT NULL DEFAULT '', version INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS notifications (
      reference TEXT PRIMARY KEY REFERENCES enquiries(reference), state TEXT NOT NULL, attempts INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS providers (id TEXT PRIMARY KEY, profile TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS content (slug TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, at TEXT DEFAULT CURRENT_TIMESTAMP, actor TEXT, event TEXT, subject TEXT);
    CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, actor TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
  `)
  database = connection
  return database
}
export function atomic<T>(fn: () => T) {
  db().exec("BEGIN IMMEDIATE")
  try {
    const result = fn()
    db().exec("COMMIT")
    return result
  } catch (error) {
    db().exec("ROLLBACK")
    throw error
  }
}
export function allowed(key: string, max: number, ms: number) {
  db().prepare("DELETE FROM limits WHERE expires <= ?").run(Date.now())
  const row = db()
    .prepare(
      "INSERT INTO limits VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",
    )
    .get(key, Date.now() + ms)
  return Number(row?.count) <= max
}
export function audit(actor: string, event: string, subject = "") {
  db().prepare("INSERT INTO audit(actor,event,subject) VALUES(?,?,?)").run(actor, event, subject)
}
export function entries(): Entry[] {
  return db()
    .prepare("SELECT profile FROM providers")
    .all()
    .map((row) => JSON.parse(String(row.profile)))
}
export function directory(): DirectoryData {
  const today = indiaDate()
  const providers: Provider[] = entries()
    .filter(
      (p) =>
        !p.sample &&
        p.status === "published" &&
        p.checked <= today &&
        p.expires >= today &&
        p.source &&
        p.registration,
    )
    .map(({ status, ...p }) => p)
  if (preview) providers.push(...samples)
  return {
    providers,
    services: specialties.filter((s) => providers.some((p) => p.services.includes(s.slug))),
    locations: [...new Set(providers.map((p) => p.city))].sort(),
  }
}
