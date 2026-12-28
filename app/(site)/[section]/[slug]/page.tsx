import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, MapPin } from "lucide-react"
import { directory } from "@/lib/db"
import { content } from "@/lib/content"
import { articles } from "@/lib/copy"
import { isKind, label, planPath, type Provider } from "@/lib/model"
import { ProviderCard, CTA } from "@/components/sections"
import { SpecialtyIcon } from "@/components/specialty-icon"

type Params = { section: string; slug: string }
type Props = { params: Promise<Params> }
async function details({ section, slug }: Params) {
  const { services, providers } = await directory()
  const specialty = section === "specialties" ? services.find((s) => s.slug === slug) : undefined
  const provider = isKind(section)
    ? providers.find((p) => p.kind === section && p.id === slug)
    : undefined
  const guide = section === "blog" && Object.hasOwn(articles, slug) ? (await content())[slug] : undefined
  const title = specialty?.name || provider?.name || guide?.title
  return { specialty, provider, guide, title, providers }
}
export async function generateMetadata({ params }: Props) {
  const { section, slug } = await params
  const { title, provider, specialty, guide } = await details({ section, slug })
  return {
    title,
    description: (
      guide?.body ||
      provider?.description ||
      "Plan " + specialty?.topic + " in Gujarat, India."
    ).slice(0, 155),
    alternates: { canonical: "/" + section + "/" + slug },
  }
}
function Profile({ p }: { p: Provider }) {
  const hospital = p.kind === "hospitals"
  const fields = [
    [hospital ? "Facilities" : "Qualifications", p.qualification],
    ["Hospital", p.affiliation],
    ["Languages", p.languages],
    ["Consultations", p.methods],
    ["Availability", p.availability],
    ["Address", p.address],
    ["Contact", p.contact],
    [hospital ? "Facility ID" : "Registration", p.registration],
    ["Review date", p.checked],
    ["Fees", p.fee || "Request a written estimate"],
  ]
  return (
    <div className="split">
      <article className="prose">
        {p.sample && (
          <div className="notice">
            Fictional example. No credentials have been verified and no appointment can be booked with
            this provider.
          </div>
        )}
        <h2>{p.services.map(label).join(" · ")}</h2>
        <p>{p.description}</p>
        <p>
          Confirm available dates, accessibility, exclusions and follow-up arrangements with the
          provider.
        </p>
        <Link
          className="btn"
          href={planPath(p.services.length === 1 ? p.services[0] : "", p.city, p.id)}
        >
          Request consultation <ArrowRight size={18} />
        </Link>
      </article>
      <dl className="panel facts">
        {fields
          .filter(([, value]) => value)
          .map(([title, value]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        {p.source && (
          <a className="textLink" target="_blank" href={p.source} rel="noreferrer">
            Verification source ↗
          </a>
        )}
        {p.address && (
          <a
            className="textLink"
            rel="noreferrer"
            href={
              "https://www.google.com/maps/search/?api=1&query=" +
              encodeURIComponent(p.address + ", " + p.city)
            }
          >
            Directions <MapPin size={16} />
          </a>
        )}
      </dl>
    </div>
  )
}
export default async function Detail({ params }: Props) {
  const { section, slug } = await params
  const { specialty, provider, guide, title, providers } = await details({ section, slug })
  if (!title) notFound()
  const related = providers.filter((p) =>
    specialty
      ? p.services.includes(slug)
      : provider &&
        provider.kind !== p.kind &&
        provider.city === p.city &&
        (provider.hospitalId === p.id || p.hospitalId === provider.id),
  )
  return (
    <>
      <div className="tint">
        <div className="wrap pageHead">
          <Link href={"/" + section} className="textLink">
            ← All {section === "blog" ? "guides" : section}
          </Link>
          <h1>
            {specialty && <SpecialtyIcon slug={slug} />}
            {title}
          </h1>
          {provider && <p>{provider.city}, Gujarat</p>}
        </div>
      </div>
      <section className="wrap block">
        {provider && <Profile p={provider} />}
        {guide && (
          <article className="prose">
            {guide.body.split("\n\n").map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </article>
        )}
        {specialty && (
          <div className="split">
            <div className="prose">
              <h2>Planning your appointment</h2>
              <p>
                Explore providers for {specialty.topic} in Gujarat. Ask for a written estimate, including
                any follow-up charges.
              </p>
              <Link className="btn" href={planPath(slug)}>
                Request consultation <ArrowRight size={19} />
              </Link>
            </div>
            <div>
              <details open>
                <summary>What should I ask the clinician?</summary>
                <p>
                  {specialty.question} Ask about risks, alternatives and any travel restrictions before
                  deciding.
                </p>
              </details>
              <details>
                <summary>Can I arrange follow-up from abroad?</summary>
                <p>
                  A coordinator can check availability and fees. Confirm with your clinician whether
                  remote review is appropriate and available where you live.
                </p>
              </details>
            </div>
          </div>
        )}
      </section>
      {(["doctors", "hospitals"] as const).map((kind) => {
        const list = related.filter((p) => p.kind === kind)
        return list.length ? (
          <section className="wrap block" key={kind}>
            <div className="sectionHead">
              <h2>{kind === "doctors" ? "Doctors" : "Hospitals"}</h2>
            </div>
            <div className="three">
              {list.map((p) => (
                <ProviderCard key={p.id} item={p} />
              ))}
            </div>
          </section>
        ) : null
      })}
      <CTA />
    </>
  )
}
