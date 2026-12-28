"use server"
import { randomUUID } from "node:crypto"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { atomic, audit, db, entries } from "@/lib/db"
import { cities, indiaDate, specialties, stages } from "@/lib/model"
import { pages, articles } from "@/lib/copy"
import { requireStaff, signIn, signOut, usernames } from "@/lib/staff"
import { notify } from "@/lib/notify"

const value = (form: FormData, key: string) => String(form.get(key) || "").trim()
export async function login(form: FormData) {
  const name = value(form, "username")
  const password = value(form, "password")
  const code = value(form, "code")
  if (
    name.length > 31 ||
    password.length > 128 ||
    !/^\d{6}$/.test(code) ||
    !(await signIn(name, password, code))
  )
    redirect("/admin?error=login")
  redirect("/admin")
}
export async function logout() {
  await signOut()
  redirect("/admin")
}
export async function updateCase(form: FormData) {
  const user = await requireStaff()
  const ref = value(form, "reference")
  const status = z.enum(stages).safeParse(value(form, "status"))
  const assigned = user.admin ? value(form, "assigned") : user.username
  const nextAction = value(form, "nextAction")
  if (
    !status.success ||
    (assigned && !usernames().includes(assigned)) ||
    (nextAction && !z.iso.date().safeParse(nextAction).success)
  )
    redirect("/admin?error=invalid")
  const changed = atomic(() => {
    const row = db()
      .prepare(
        "UPDATE enquiries SET status=?,assigned=?,nextAction=?,version=version+1 WHERE reference=? AND version=? AND (assigned=? OR ?=1) AND status!='Withdrawn'",
      )
      .run(
        status.data,
        assigned,
        status.data === "Withdrawn" ? "" : nextAction,
        ref,
        Number(form.get("version")),
        user.username,
        Number(user.admin),
      )
    if (row.changes)
      audit(user.username, "case " + status.data + " / " + (assigned || "unassigned"), ref)
    return row.changes
  })
  if (!changed) redirect("/admin?error=conflict")
  redirect("/admin?case=" + ref + "&saved=1")
}
export async function retry(form: FormData) {
  const user = await requireStaff(true)
  const ref = value(form, "reference")
  if (/^CR-[A-F0-9]{12}$/.test(ref)) {
    await notify(ref)
    audit(user.username, "requested notification retry", ref)
  }
  redirect("/admin")
}
export async function saveContent(form: FormData) {
  const user = await requireStaff(true)
  const slug = value(form, "slug"),
    title = value(form, "title"),
    body = value(form, "body")
  if (
    !(Object.hasOwn(articles, slug) || Object.hasOwn(pages, slug)) ||
    !title ||
    !body ||
    title.length > 120 ||
    body.length > 12000
  )
    redirect("/admin?tab=content&error=invalid")
  atomic(() => {
    db()
      .prepare(
        "INSERT INTO content VALUES(?,?,?) ON CONFLICT(slug) DO UPDATE SET title=excluded.title,body=excluded.body",
      )
      .run(slug, title, body)
    audit(user.username, "edited content", slug)
  })
  revalidatePath("/", "layout")
  redirect("/admin?tab=content&saved=1")
}
const record = z.object({
  name: z.string().min(2).max(90),
  kind: z.enum(["doctors", "hospitals"]),
  city: z.enum(cities),
  services: z.array(z.enum(specialties.map((s) => s.slug))).min(1),
  description: z.string().min(10).max(1500),
  languages: z.string().min(2).max(100),
  qualification: z.string().min(2).max(250),
  affiliation: z.string().max(100),
  address: z.string().max(220),
  contact: z.string().max(120),
  fee: z.string().max(100),
  registration: z.string().max(120),
  source: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(500)]),
  checked: z.union([z.literal(""), z.iso.date()]),
  expires: z.union([z.literal(""), z.iso.date()]),
  availability: z.enum(["By request", "Weekdays", "Weekends", "Weekdays and weekends"]),
  methods: z.enum(["Online", "In person", "In person, Online"]),
  status: z.enum(["draft", "published", "inactive"]),
})
export async function saveProvider(form: FormData) {
  const user = await requireStaff(true)
  const id = value(form, "id") || randomUUID()
  const data = record.safeParse({
    ...Object.fromEntries([...form.keys()].map((k) => [k, value(form, k)])),
    services: form.getAll("services"),
  })
  if (!data.success || !z.uuid().safeParse(id).success) redirect("/admin?tab=providers&error=invalid")
  const p = data.data
  const existing = entries().find((e) => e.id === id)
  if (existing && existing.kind !== p.kind) redirect("/admin?tab=providers&error=invalid")
  const valid =
    p.source &&
    p.registration &&
    p.checked &&
    p.checked <= indiaDate() &&
    p.expires >= indiaDate() &&
    form.get("confirmed") === "on" &&
    (p.kind === "doctors" ? p.affiliation : p.address && p.contact)
  const blocked = p.status === "published" && !valid
  const status = blocked ? "draft" : p.status
  atomic(() => {
    db()
      .prepare(
        "INSERT INTO providers VALUES(?,?) ON CONFLICT(id) DO UPDATE SET profile=excluded.profile",
      )
      .run(id, JSON.stringify({ ...p, id, status, sample: false }))
    audit(user.username, "provider " + status, id)
  })
  revalidatePath("/", "layout")
  redirect("/admin?tab=providers&" + (blocked ? "edit=" + id + "&error=review" : "saved=1"))
}
