"use server"
import { randomUUID } from "node:crypto"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { audit, db, dbDate } from "@/lib/db"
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
    (assigned && !(await usernames()).includes(assigned)) ||
    (nextAction && !z.iso.date().safeParse(nextAction).success)
  )
    redirect("/admin?error=invalid")
  const changed = await db().$transaction(async (tx) => {
    const changes = {
      status: status.data,
      assigned: assigned || null,
      nextAction: status.data === "Withdrawn" ? null : dbDate(nextAction),
    }
    const version = Number(form.get("version"))
    if (!Number.isSafeInteger(version) || version < 1 || version >= 2147483647) return false
    const row = await tx.patientCase.updateMany({
      where: {
        reference: ref,
        version,
        status: { not: "Withdrawn" },
        ...(user.admin ? {} : { assigned: user.username }),
      },
      data: { ...changes, version: { increment: 1 } },
    })
    if (!row.count) return false
    await tx.caseHistory.create({
      data: { reference: ref, actor: user.username, version: version + 1, ...changes },
    })
    if (status.data === "Withdrawn") {
      const initial = await tx.consent.findUniqueOrThrow({
        where: { reference_accepted: { reference: ref, accepted: true } },
      })
      await tx.consent.create({
        data: { reference: ref, version: initial.version, text: initial.text, accepted: false },
      })
    }
    await audit(user.username, "case " + status.data + " / " + (assigned || "unassigned"), ref, tx)
    return true
  })
  if (!changed) redirect("/admin?error=conflict")
  redirect("/admin?case=" + ref + "&saved=1")
}
export async function retry(form: FormData) {
  const user = await requireStaff(true)
  const ref = value(form, "reference")
  if (/^CR-[A-F0-9]{12}$/.test(ref)) {
    await notify(ref)
    await audit(user.username, "requested notification retry", ref)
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
  await db().$transaction(async (tx) => {
    await tx.content.upsert({ where: { slug }, create: { slug, title, body }, update: { title, body } })
    await audit(user.username, "edited content", slug, tx)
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
  hospitalId: z.union([z.literal(""), z.uuid()]).default(""),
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
  const linked =
    p.kind === "doctors" && p.hospitalId
      ? await db().hospital.findFirst({ where: { id: p.hospitalId, provider: { city: p.city } } })
      : null
  if (p.hospitalId && !linked && p.kind === "doctors") redirect("/admin?tab=providers&error=invalid")
  const existing = await db().provider.findUnique({ where: { id }, select: { kind: true } })
  if (existing && existing.kind !== p.kind) redirect("/admin?tab=providers&error=invalid")
  const valid =
    p.source &&
    p.registration &&
    p.checked &&
    p.checked <= indiaDate() &&
    p.expires >= indiaDate() &&
    form.get("confirmed") === "on" &&
    (p.kind === "doctors" ? linked || p.affiliation : p.address && p.contact)
  const blocked = p.status === "published" && !valid
  const status = blocked ? "draft" : p.status
  await db().$transaction(async (tx) => {
    const { kind, name, city, languages, description, methods, availability, fee, address, contact } = p
    const attrs = {
      name,
      city,
      languages,
      description,
      methods,
      availability,
      fee,
      address,
      contact,
      status,
    }
    if (existing) await tx.provider.update({ where: { id }, data: attrs })
    else await tx.provider.create({ data: { id, kind, ...attrs } })
    const evidence = {
      source: p.source,
      registration: p.registration,
      checked: dbDate(p.checked),
      expires: dbDate(p.expires),
      reviewer: valid ? user.username : null,
    }
    await tx.providerCheck.upsert({
      where: { providerId: id },
      create: { providerId: id, ...evidence },
      update: evidence,
    })
    if (kind === "doctors") {
      const doctor = { qualification: p.qualification, externalAffiliation: linked ? "" : p.affiliation }
      await tx.doctor.upsert({ where: { id }, create: { id, ...doctor }, update: doctor })
      await tx.doctorSpecialty.deleteMany({ where: { doctorId: id } })
      await tx.doctorSpecialty.createMany({ data: p.services.map((slug) => ({ doctorId: id, slug })) })
      await tx.doctorHospital.deleteMany({ where: { doctorId: id } })
      if (linked) await tx.doctorHospital.create({ data: { doctorId: id, hospitalId: linked.id } })
    } else {
      await tx.hospital.upsert({
        where: { id },
        create: { id, facilities: p.qualification },
        update: { facilities: p.qualification },
      })
      await tx.hospitalSpecialty.deleteMany({ where: { hospitalId: id } })
      await tx.hospitalSpecialty.createMany({
        data: p.services.map((slug) => ({ hospitalId: id, slug })),
      })
    }
    await audit(user.username, "provider " + status, id, tx)
  })
  revalidatePath("/", "layout")
  redirect("/admin?tab=providers&" + (blocked ? "edit=" + id + "&error=review" : "saved=1"))
}
