import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ChevronDown,
  ClipboardList,
  MapPin,
  MessagesSquare,
  Route,
} from "lucide-react"
import { db } from "@/lib/db"
import { faq, journey } from "@/lib/copy"
import { providerPath, label, type Provider, type Specialty, type Kind } from "@/lib/model"
import { SpecialtyIcon } from "./specialty-icon"

export function SectionHead({ title, href, text }: { title: string; href?: string; text?: string }) {
  return (
    <div className="sectionHead">
      <h2>{title}</h2>
      {href && (
        <Link className="textLink" href={href}>
          {text}
          <ArrowRight size={18} />
        </Link>
      )}
    </div>
  )
}
export function Specialties({ items }: { items: Specialty[] }) {
  return items.length ? (
    <div className="specialtyGrid">
      {items.map((s) => (
        <Link href={"/specialties/" + s.slug} key={s.slug}>
          <SpecialtyIcon slug={s.slug} />
          {s.name}
        </Link>
      ))}
    </div>
  ) : (
    <p>Specialties will appear here once local providers have completed review.</p>
  )
}
export function Steps() {
  return (
    <div className="three">
      {journey.map(([title, copy], i) => {
        const Icon = [ClipboardList, MessagesSquare, Route][i]
        return (
          <div className="step" key={title}>
            <span>
              <Icon size={28} /> 0{i + 1}
            </span>
            <h3>{title}</h3>
            <p>{copy}</p>
          </div>
        )
      })}
    </div>
  )
}
export function ProviderCard({ item }: { item: Provider }) {
  const hospital = item.kind === "hospitals"
  return (
    <Link className="providerCard" href={providerPath(item)}>
      <div className="cardTop">
        <span className="avatar">
          {hospital ? (
            <Building2 />
          ) : (
            item.name
              .replace(/^Dr\. /, "")
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])
              .join("")
          )}
        </span>
        {item.sample ? (
          <span className="tag">Example profile</span>
        ) : (
          <span className="tag verified">
            <BadgeCheck size={15} />
            Identity checked
          </span>
        )}
      </div>
      <h3>{item.name}</h3>
      <p>{item.services.map(label).join(" · ")}</p>
      {!hospital && (
        <p>
          {item.qualification}
          {item.affiliation ? " · " + item.affiliation : ""}
        </p>
      )}
      <div className="cardBottom">
        <MapPin size={16} />
        {item.city}, Gujarat <ArrowRight size={20} />
      </div>
    </Link>
  )
}
export function Featured({ items, kind }: { items: Provider[]; kind: Kind }) {
  const subset = items.filter((p) => p.kind === kind).slice(0, 3)
  return subset.length ? (
    <section className="wrap block">
      <SectionHead title={"Featured " + kind} href={"/" + kind} text={"View all " + kind} />
      <div className="three">
        {subset.map((p) => (
          <ProviderCard key={p.id} item={p} />
        ))}
      </div>
    </section>
  ) : null
}
export async function Packages() {
  const packagesList = await db().servicePackage.findMany({ orderBy: { position: "asc" } })
  return (
    <>
      <div className="three">
        {packagesList.map(({ title, description: copy }) => (
          <article className="panel" key={title}>
            <h3>{title}</h3>
            <p>{copy}</p>
            <Link href="/plan" className="textLink">
              Request an estimate <ArrowRight size={17} />
            </Link>
          </article>
        ))}
      </div>
      <p className="fine">
        Enquiries are free. Request a written quote for coordination. Provider charges are separate.
      </p>
    </>
  )
}
export function Questions() {
  return (
    <div className="questions">
      {faq.map(([q, a]) => (
        <details key={q}>
          <summary>
            {q}
            <ChevronDown size={20} />
          </summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  )
}
export function CTA() {
  return (
    <section className="wrap cta">
      <div>
        <h2>Let’s plan your visit</h2>
        <p>Tell us what you need, for yourself or someone at home.</p>
      </div>
      <Link href="/plan" className="btn">
        Plan your visit <ArrowRight size={19} />
      </Link>
    </section>
  )
}
