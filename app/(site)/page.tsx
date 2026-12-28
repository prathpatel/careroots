import Link from "next/link"
import { ArrowRight, CirclePlay, HandHeart, ReceiptIndianRupee, ShieldCheck } from "lucide-react"
import { directory } from "@/lib/db"
import { Finder } from "@/components/search"
import {
  CTA,
  Featured,
  Packages,
  Questions,
  SectionHead,
  Specialties,
  Steps,
} from "@/components/sections"

export const metadata = { alternates: { canonical: "/" } }
export default async function Home() {
  const { services, locations, providers } = await directory()
  return (
    <>
      <section className="hero">
        <div className="heroImage">
          <img
            src="/family.webp"
            alt="A mother and her adult daughter sharing a laugh at home"
            decoding="sync"
            fetchPriority="high"
          />
        </div>
        <div className="wrap intro">
          <div className="eyebrow">
            <span />
            NRI healthcare in India
          </div>
          <h1>
            Exceptional healthcare.
            <br />
            <em>
              Closer to{" "}
              <span>
                home.
                <svg viewBox="0 0 200 15" aria-hidden>
                  <path d="M3 12Q76 -3 194 6Q198 7 197 9Q98 5 5 15Z" fill="currentColor" />
                </svg>
              </span>
            </em>
          </h1>
          <p>
            Plan your healthcare visit in Gujarat with verified providers, transparent estimates and
            personal coordination.
          </p>
          <div className="heroActions">
            <Link className="btn" href="/plan">
              Plan your visit <ArrowRight size={20} />
            </Link>
            <Link className="watchLink" href="/how-it-works">
              <CirclePlay size={25} strokeWidth={1.7} />
              How it works
            </Link>
          </div>
        </div>
        <div className="wrap finderFloat">
          <Finder locations={locations} services={services} />
        </div>
      </section>
      <section className="wrap trust" aria-label="How we help">
        <Link href="/verification">
          <span>
            <ShieldCheck />
          </span>
          <div>
            <h3>Verified providers</h3>
            <p>Credentials checked by our team</p>
          </div>
        </Link>
        <Link href="/compare-costs">
          <span>
            <ReceiptIndianRupee />
          </span>
          <div>
            <h3>Transparent estimates</h3>
            <p>Understand costs before you travel</p>
          </div>
        </Link>
        <Link href="/how-it-works">
          <span>
            <HandHeart />
          </span>
          <div>
            <h3>Personal coordination</h3>
            <p>One point of contact for your visit</p>
          </div>
        </Link>
      </section>
      <section className="wrap block specialtiesBlock">
        <SectionHead title="Explore specialties" href="/specialties" text="View all specialties" />
        <Specialties items={services.slice(0, 6)} />
      </section>
      <div className="tint">
        <section className="wrap block">
          <SectionHead title="How it works" href="/how-it-works" text="See the full journey" />
          <Steps />
        </section>
      </div>
      <Featured items={providers} kind="hospitals" />
      <Featured items={providers} kind="doctors" />
      <section className="wrap split band">
        <div>
          <h2>Support across time zones</h2>
          <p>
            Whether you’re coming home for a few weeks or helping a parent from abroad, tell us when to
            reach you and which language you prefer.
          </p>
          <Link className="textLink" href="/about">
            About CareRoots <ArrowRight size={17} />
          </Link>
        </div>
        <div>
          <h2>What’s in an estimate?</h2>
          <p>
            Check what each provider includes, set aside a budget for transport and ask your clinician
            about follow-up visits before booking your return.
          </p>
          <Link className="textLink" href="/compare-costs">
            Compare costs <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <section className="wrap block">
        <SectionHead title="Ways we can help" href="/pricing" text="Service pricing" />
        <Packages />
      </section>
      <section className="wrap block">
        <SectionHead title="Frequently asked questions" />
        <Questions />
      </section>
      <CTA />
      {process.env.SITE_URL && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "CareRoots",
              url: process.env.SITE_URL,
            }),
          }}
        />
      )}
    </>
  )
}
