import Link from "next/link"
import { Brand } from "@/components/header"
import { db, entries, preview, audit, dateOnly } from "@/lib/db"
import { content } from "@/lib/content"
import { staff, usernames } from "@/lib/staff"
import { countries } from "@/lib/enquiry"
import {
  type Query,
  type Entry,
  param,
  cities,
  specialties,
  label,
  stages,
  indiaDate,
} from "@/lib/model"
import { login, logout, retry, saveContent, saveProvider, updateCase } from "./actions"
import "./admin.css"

export const metadata = { title: "Staff workspace", robots: { index: false, follow: false } }
export const dynamic = "force-dynamic"
const errors: Record<string, string> = {
  login: "Unable to sign in. Check your credentials and authenticator code, or wait before retrying.",
  invalid: "Check all fields before saving. At least one specialty is required for a provider.",
  conflict: "The enquiry changed or is unavailable. Open it again to see the latest status.",
  review:
    "Saved as a draft. Publication requires a completed review, current dates, source, identifier and affiliation or facility contact details.",
}
type User = { username: string; admin: boolean }
async function CaseList({ user, query }: { user: User; query: Query }) {
  const status = param(query.status)
  const cases = await db().patientCase.findMany({
    where: { ...(user.admin ? {} : { assigned: user.username }), ...(status ? { status } : {}) },
    select: {
      reference: true,
      assigned: true,
      nextAction: true,
      status: true,
      enquiry: { select: { created: true } },
    },
    orderBy: { enquiry: { created: "desc" } },
  })
  await audit(user.username, "viewed inbox")
  return (
    <>
      <div className="sectionHead">
        <h2>Enquiries ({cases.length})</h2>
        <form action="/admin" className="fields inline">
          <select name="status" defaultValue={status} aria-label="Status filter">
            <option value="">All stages</option>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button className="btn small">Filter</button>
        </form>
      </div>
      {!cases.length ? (
        <div className="panel">
          <h3>No enquiries here yet</h3>
          <p>
            {user.admin
              ? "New visit requests arrive in this inbox."
              : "Your assigned enquiries will appear here."}
          </p>
        </div>
      ) : (
        <div className="panel list">
          {cases.map((r) => (
            <Link prefetch={false} key={String(r.reference)} href={"/admin?case=" + r.reference}>
              <div>
                <strong>{String(r.reference)}</strong>
                <p>
                  {dateOnly(r.enquiry.created)} · {r.assigned || "Unassigned"}
                </p>
              </div>
              <span>{r.nextAction ? "Next " + dateOnly(r.nextAction) : ""}</span>
              <span className="tag verified">{r.status}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
async function CaseDetail({ user, id }: { user: User; id: string }) {
  const row = await db().patientCase.findFirst({
    where: { reference: id, ...(user.admin ? {} : { assigned: user.username }) },
    include: {
      enquiry: { include: { notification: true, consents: { where: { accepted: true } } } },
      history: { orderBy: { version: "desc" } },
    },
  })
  if (!row) return <p>Enquiry unavailable.</p>
  await audit(user.username, "viewed enquiry", id)
  const d = row.enquiry
  const consent = d.consents[0]
  const state = d.notification?.state ?? "disabled"
  const details = [
    ["Name", d.name],
    ["Country", countries.find((c) => c.code === d.country)?.name],
    ["Email", d.email],
    ["Phone", d.phone ? d.dial + " " + d.phone : ""],
    ["Contact", d.channel + " · " + d.language],
    ["Best time", d.time + " · " + d.timezone],
    ["Service", label(d.service || "") || "Undecided"],
    ["Provider", d.providerName],
    ["City", d.city || "Any"],
    ["Arrival", dateOnly(d.arrival)],
    ["Consent", consent.text + " (" + consent.version + ", " + consent.at.toISOString() + ")"],
    ["Staff email", state],
  ]
  return (
    <>
      <div className="sectionHead">
        <h2>{id}</h2>
        <Link className="textLink" href="/admin">
          Back to inbox
        </Link>
      </div>
      <div className="split">
        <dl className="panel facts">
          {details
            .filter(([, v]) => v)
            .map(([name, value]) => (
              <div key={String(name)}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
        </dl>
        <div>
          {row.status === "Withdrawn" ? (
            <div className="notice">Consent withdrawn. Do not contact this person.</div>
          ) : (
            <form action={updateCase} className="panel fields">
              <h3>Coordinate visit</h3>
              <input type="hidden" name="reference" value={id} />
              <input type="hidden" name="version" value={String(row.version)} />
              {user.admin && (
                <label>
                  Assigned to
                  <select name="assigned" defaultValue={row.assigned || ""}>
                    <option value="">Unassigned</option>
                    {(await usernames()).map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Stage
                <select name="status" defaultValue={String(row.status)}>
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Next action date
                <input type="date" name="nextAction" defaultValue={dateOnly(row.nextAction)} />
              </label>
              <p className="fine">Withdrawn permanently stops coordination for this enquiry.</p>
              <button className="btn">Save changes</button>
            </form>
          )}
          {user.admin && ["failed", "queued"].includes(String(state)) && (
            <form action={retry}>
              <input type="hidden" value={id} name="reference" />
              <button className="textLink spaced">Retry staff notification</button>
            </form>
          )}
        </div>
      </div>
      <section className="panel list spaced">
        <h3>Case history</h3>
        {row.history.map((h) => (
          <div key={h.version}>
            <p>
              {h.at.toISOString().slice(0, 16).replace("T", " ")} UTC · {h.actor || "Website"}
            </p>
            <span>
              {h.status} · {h.assigned || "Unassigned"}
            </span>
            {h.nextAction && <span>Next {dateOnly(h.nextAction)}</span>}
          </div>
        ))}
      </section>
    </>
  )
}
function ProviderEdit({ p, hospitals }: { p?: Entry; hospitals: Entry[] }) {
  const field = (name: keyof Entry, title: string, required = false, max = 100, type = "text") => (
    <label>
      {title}
      <input
        name={name}
        required={required}
        maxLength={max}
        type={type}
        defaultValue={String(p?.[name] || "")}
      />
    </label>
  )
  return (
    <form className="panel fields formGrid" action={saveProvider}>
      <h2 className="wide">{p ? "Edit provider" : "New provider"}</h2>
      <input type="hidden" name="id" value={p?.id || ""} />
      <label>
        Directory
        <select name="kind" defaultValue={p?.kind}>
          {(!p || p.kind === "doctors") && <option value="doctors">Doctors</option>}
          {(!p || p.kind === "hospitals") && <option value="hospitals">Hospitals</option>}
        </select>
      </label>
      {field("name", "Name", true, 90)}
      <label>
        City
        <select name="city" defaultValue={p?.city}>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      {field("languages", "Languages", true)}
      {field("qualification", "Qualifications or facilities", true, 250)}
      {(!p || p.kind === "doctors") && (
        <>
          <label>
            Link to a listed hospital
            <select name="hospitalId" defaultValue={p?.hospitalId || ""}>
              <option value="">No linked hospital</option>
              {hospitals.map((h) => (
                <option value={h.id} key={h.id}>
                  {h.name} · {h.city}
                </option>
              ))}
            </select>
          </label>
          <label>
            Hospital affiliation for doctors (if unlisted)
            <input
              name="affiliation"
              maxLength={100}
              defaultValue={p?.hospitalId ? "" : p?.affiliation}
            />
          </label>
        </>
      )}
      {p?.kind === "hospitals" && <input type="hidden" name="affiliation" value="" />}
      {field("address", "Facility address", false, 220)}
      {field("contact", "Public facility contact", false, 120)}
      <label>
        Consultation methods
        <select name="methods" defaultValue={p?.methods}>
          <option>In person</option>
          <option>Online</option>
          <option>In person, Online</option>
        </select>
      </label>
      {field("fee", "Published fee and currency")}
      <label>
        Availability
        <select name="availability" defaultValue={p?.availability}>
          <option>By request</option>
          <option>Weekdays</option>
          <option>Weekends</option>
          <option>Weekdays and weekends</option>
        </select>
      </label>
      <label className="wide">
        Biography or facility description
        <textarea
          required
          minLength={10}
          maxLength={1500}
          name="description"
          defaultValue={p?.description}
        />
      </label>
      <fieldset className="wide">
        <legend>Specialties</legend>
        {specialties.map((s) => (
          <label className="check" key={s.slug}>
            <input
              type="checkbox"
              name="services"
              value={s.slug}
              defaultChecked={p?.services.includes(s.slug)}
            />
            {s.name}
          </label>
        ))}
      </fieldset>
      <h3 className="wide">Verification and publication</h3>
      {field("registration", "Registration or facility ID", false, 120)}
      {field("source", "Public verification source (HTTPS)", false, 500, "url")}
      {field("checked", "Checked on", false, 10, "date")}
      {field("expires", "Check valid through", false, 10, "date")}
      <label>
        Status
        <select name="status" defaultValue={p?.status}>
          <option>draft</option>
          <option>published</option>
          <option>inactive</option>
        </select>
      </label>
      <label className="check">
        <input type="checkbox" name="confirmed" />I reviewed all credentials, claims and permission to
        list this provider.
      </label>
      <button className="btn">Save profile</button>
      <Link className="textLink" href="/admin?tab=providers">
        Cancel
      </Link>
    </form>
  )
}
async function ProviderList({ edit }: { edit: string }) {
  const all = await entries()
  if (edit)
    return (
      <ProviderEdit
        hospitals={all.filter((h) => h.kind === "hospitals")}
        p={all.find((p) => p.id === edit)}
      />
    )
  return (
    <>
      <div className="sectionHead">
        <h2>Provider reviews</h2>
        <Link href="/admin?tab=providers&edit=new" className="btn small">
          Add provider
        </Link>
      </div>
      <div className="panel list">
        {!all.length && <p>No providers have been added. Example profiles are excluded from review.</p>}
        {all.map((p) => (
          <Link key={p.id} href={"/admin?tab=providers&edit=" + p.id}>
            {p.name} · {p.city}
            <span className="tag">
              {p.status === "published" && p.expires < indiaDate() ? "expired" : p.status}
            </span>
          </Link>
        ))}
      </div>
    </>
  )
}
async function Content({ edit }: { edit: string }) {
  const all = await content()
  if (Object.hasOwn(all, edit))
    return (
      <form action={saveContent} className="panel fields">
        <h2>Edit page</h2>
        <input type="hidden" name="slug" value={edit} />
        <label>
          Title
          <input name="title" maxLength={120} required defaultValue={all[edit].title} />
        </label>
        <label>
          Body
          <textarea name="body" rows={12} maxLength={12000} required defaultValue={all[edit].body} />
        </label>
        <p>Changes are public immediately. Publish only approved copy.</p>
        <button className="btn">Save page</button>
      </form>
    )
  return (
    <div className="panel list">
      {Object.entries(all).map(([slug, c]) => (
        <Link key={slug} href={"/admin?tab=content&edit=" + slug}>
          {c.title}
          <span className="textLink">Edit</span>
        </Link>
      ))}
    </div>
  )
}
async function History({ user }: { user: User }) {
  await audit(user.username, "viewed audit log")
  return (
    <div className="panel list">
      <h2>Latest 100 events</h2>
      {(await db().audit.findMany({ orderBy: { id: "desc" }, take: 100 })).map((r) => (
        <div key={String(r.id)}>
          <p>
            {r.at.toISOString().slice(0, 19).replace("T", " ")} UTC · {r.actor}
          </p>
          {r.event} {r.subject}
        </div>
      ))}
    </div>
  )
}
export default async function Admin({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await staff()
  const q = await searchParams
  const tab = user?.admin ? param(q.tab) : ""
  const error = param(q.error)
  return (
    <main className="staff">
      <div className="wrap">
        <div className="sectionHead">
          <Brand />
          {user && (
            <form action={logout}>
              {user.username} · <button className="textLink">Sign out</button>
            </form>
          )}
        </div>
        {user ? (
          <>
            <h1>Staff workspace</h1>
            <nav>
              {["Enquiries", ...(user.admin ? ["Providers", "Content", "Audit"] : [])].map((key, i) => (
                <Link
                  key={key}
                  prefetch={false}
                  href={i ? "/admin?tab=" + key.toLowerCase() : "/admin"}
                  className={tab === (i ? key.toLowerCase() : "") ? "active" : ""}
                >
                  {key}
                </Link>
              ))}
            </nav>
            {Object.hasOwn(errors, error) && (
              <p role="alert" className="error">
                {errors[error]}
              </p>
            )}
            {q.saved && (
              <p role="status" className="notice">
                Changes saved.
              </p>
            )}
            {tab === "providers" ? (
              <ProviderList edit={param(q.edit)} />
            ) : tab === "content" ? (
              <Content edit={param(q.edit)} />
            ) : tab === "audit" ? (
              <History user={user} />
            ) : q.case ? (
              <CaseDetail user={user} id={param(q.case)} />
            ) : (
              <CaseList user={user} query={q} />
            )}
          </>
        ) : (
          <form action={login} className="panel fields login">
            <h1>Staff sign in</h1>
            {error && (
              <p className="error" role="alert">
                {errors.login}
              </p>
            )}
            <label>
              Username
              <input name="username" autoComplete="username" required maxLength={31} />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
              />
            </label>
            <label>
              Authenticator code
              <input
                name="code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
                required
                maxLength={6}
              />
            </label>
            <button className="btn">Sign in</button>
            {preview && !(await usernames()).length && (
              <p className="fine">
                For a local test account, run <code>npm run staff:add -- manager admin</code> in the
                project folder.
              </p>
            )}
          </form>
        )}
      </div>
    </main>
  )
}
