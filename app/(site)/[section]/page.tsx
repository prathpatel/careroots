import Link from "next/link"
import { notFound } from "next/navigation"
import { MessageCircle, Mail, ArrowRight } from "lucide-react"
import { type Query, isKind } from "@/lib/model"
import { articles, pages } from "@/lib/copy"
import { directory, whatsapp, contactEmail, preview, intakeOpen } from "@/lib/db"
import { sitePreview } from "@/lib/site"
import { content } from "@/lib/content"
import { CTA, Packages, Questions, Specialties, Steps } from "@/components/sections"
import { Directory } from "@/components/directory"

type Props = { params: Promise<{ section: string }>; searchParams: Promise<Query> }
const titles: Record<string, string> = {
  doctors: "Find doctors",
  hospitals: "Find hospitals",
  specialties: "Explore specialties",
  "how-it-works": "How it works",
  pricing: "Service packages",
  "compare-costs": "Compare healthcare costs",
  faqs: "Frequently asked questions",
  blog: "Planning guides",
  contact: "Contact us",
}
async function titleFor(key: string) {
  return Object.hasOwn(pages, key)
    ? (await content())[key].title
    : Object.hasOwn(titles, key)
      ? titles[key]
      : ""
}
export async function generateMetadata({ params }: Props) {
  const { section } = await params
  const title = await titleFor(section)
  return {
    title,
    description: Object.hasOwn(pages, section)
      ? (await content())[section].body.slice(0, 155)
      : title + " | Plan your healthcare visit to Gujarat from abroad with CareRoots.",
    alternates: { canonical: "/" + section },
  }
}
const costs = [
  [
    "Provider fees",
    "Ask for a dated, itemised quote with the provider name, currency and validity period.",
  ],
  ["Exclusions", "Check whether tests, medicines, materials, extra nights and repeat visits cost more."],
  [
    "Time and travel",
    "Budget for transport, accommodation and a companion. Discuss recovery time and return travel with your clinician.",
  ],
  [
    "Changes and follow-up",
    "Ask who will provide follow-up, what it costs and what happens if plans change. Confirm cancellation terms in writing.",
  ],
]
export default async function Section({ params, searchParams }: Props) {
  const { section } = await params
  if (isKind(section)) return <Directory kind={section} filters={await searchParams} />
  const title = await titleFor(section)
  if (!title) notFound()
  const copy = await content()
  return (
    <>
      <div className="tint">
        <div className="wrap pageHead">
          <Link href="/" className="textLink">
            Home
          </Link>
          <h1>{title}</h1>
        </div>
      </div>
      <section className="wrap block">
        {section === "specialties" && <Specialties items={(await directory()).services} />}
        {section === "faqs" && <Questions />}
        {section === "pricing" && (
          <>
            <Packages />
            <Link className="textLink spaced" href="/compare-costs">
              How to compare provider quotes <ArrowRight size={17} />
            </Link>
          </>
        )}
        {section === "how-it-works" && (
          <>
            <Steps />
            <div className="prose spaced">
              <h2>Before you leave India</h2>
              <p>
                Ask your clinician for a written follow-up plan, a contact for complications and a visit
                summary for your usual doctor. Check who to contact if an appointment changes after you
                travel.
              </p>
              <Link href="/verification" className="textLink">
                How we check providers <ArrowRight size={17} />
              </Link>
            </div>
          </>
        )}
        {section === "compare-costs" && (
          <div className="prose">
            <p>
              Compare the same services side by side. An unknown charge should stay open until the
              provider confirms it. Consider the clinician’s qualifications, facilities and availability
              alongside price.
            </p>
            {costs.map(([title, text]) => (
              <article key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        )}
        {section === "blog" && (
          <div className="three">
            {Object.keys(articles).map((k) => (
              <Link className="panel" key={k} href={"/blog/" + k}>
                <h3>{copy[k].title}</h3>
                <p>{copy[k].body.split(".")[0]}.</p>
                <span className="textLink">
                  Read guide <ArrowRight size={16} />
                </span>
              </Link>
            ))}
          </div>
        )}
        {section === "contact" && (
          <div className="prose">
            {intakeOpen ? (
              <>
                <h2>Speak with a coordinator</h2>
                <p>
                  Leave your contact details and preferred time. Choose English, Gujarati or Hindi for
                  your conversation.
                </p>
                <Link href="/plan" className="btn">
                  Request a call <ArrowRight size={18} />
                </Link>
              </>
            ) : (
              <>
                <h2>Call requests are closed</h2>
                <Link href="/how-it-works" className="textLink">
                  Learn how coordination works <ArrowRight size={18} />
                </Link>
              </>
            )}
            {contactEmail && (
              <a className="textLink" href={"mailto:" + contactEmail}>
                <Mail size={18} />
                {contactEmail}
              </a>
            )}
            {whatsapp && (
              <a className="textLink" rel="noreferrer" href={whatsapp}>
                <MessageCircle size={18} />
                Chat on WhatsApp
              </a>
            )}
            <p>
              For general questions only. Please keep diagnoses and medical records private. If you need
              urgent help, contact local emergency services.
            </p>
            <Link className="textLink" href="/grievances">
              Concerns and complaints <ArrowRight size={17} />
            </Link>
          </div>
        )}
        {Object.hasOwn(pages, section) && (
          <article className="prose">
            {sitePreview && !["about", "verification"].includes(section) && (
              <p className="notice">Draft for review. Online enquiries are closed.</p>
            )}
            {preview && !["about", "verification"].includes(section) && (
              <p className="notice">Draft for review. This preview is for test enquiries only.</p>
            )}
            {copy[section].body.split("\n\n").map((text, i) => (
              <p key={i}>{text}</p>
            ))}
            <Link href="/contact" className="textLink">
              Contact us <ArrowRight size={17} />
            </Link>
          </article>
        )}
      </section>
      {section !== "contact" && <CTA />}
    </>
  )
}
