import { countries } from "@/lib/enquiry"
import Link from "next/link"
import { LockKeyhole } from "lucide-react"
import { directory, intakeOpen, preview } from "@/lib/db"
import { indiaDate, param, type Query } from "@/lib/model"
import VisitForm from "@/components/visit-form"
export const metadata = { title: "Plan your healthcare visit", alternates: { canonical: "/plan" } }
export default async function Plan({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams
  const { locations, services, providers } = await directory()
  const provider = providers.find((p) => p.id === param(query.provider))
  const city = provider?.city || locations.find((c) => c === param(query.city)) || ""
  const service = services.find((s) => s.slug === param(query.service))?.slug || ""
  return (
    <div className="tint">
      <div className="wrap block planGrid">
        <div className="prose">
          <div className="eyebrow">
            <span />
            Visit enquiry
          </div>
          <h1>Plan your healthcare visit</h1>
          <p>
            Tell us about your trip. A coordinator can help check provider options, estimates and next
            steps. This is an enquiry, not a booking.
          </p>
          <p className="safety">
            <LockKeyhole size={19} />
            Keep medical details and records out of this form. For emergencies, contact local emergency
            services.
          </p>
        </div>
        {intakeOpen ? (
          <VisitForm
            countries={countries}
            locations={locations}
            services={services}
            city={city}
            service={service}
            provider={provider}
            today={indiaDate()}
            preview={preview}
          />
        ) : (
          <div className="panel">
            <h2>Enquiries are closed</h2>
            <p>Online coordination is not available yet.</p>
            <Link className="textLink" href="/contact">
              Contact options
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
