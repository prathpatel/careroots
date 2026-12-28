import Header, { Brand } from "@/components/header"
import Link from "next/link"
import { directory } from "@/lib/db"
import { pages } from "@/lib/copy"
import { sitePreview } from "@/lib/site"
export const dynamic = "force-dynamic"
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      {sitePreview && (
        <div className="previewNotice">
          <strong>CareRoots preview</strong> · Visit enquiries and bookings are closed.
        </div>
      )}
      <Header services={(await directory()).services} />
      <main id="main">{children}</main>
      <footer>
        <div className="wrap">
          <div className="footerGrid">
            <div>
              <Brand />
              <p>Personal healthcare coordination for overseas Indians and their families in Gujarat.</p>
            </div>
            <div>
              <strong>Find care</strong>
              <Link href="/doctors">Find doctors</Link>
              <Link href="/hospitals">Find hospitals</Link>
              <Link href="/specialties">Specialties</Link>
              <Link href="/compare-costs">Compare costs</Link>
            </div>
            <div>
              <strong>CareRoots</strong>
              <Link href="/about">About us</Link>
              <Link href="/how-it-works">How it works</Link>
              <Link href="/pricing">Pricing</Link>
              <Link href="/blog">Planning guides</Link>
            </div>
            <div>
              <strong>Support</strong>
              <Link href="/contact">Contact us</Link>
              <Link href="/faqs">FAQs</Link>
              <Link href="/verification">Provider checks</Link>
              <Link href="/admin" prefetch={false}>
                Staff sign in
              </Link>
            </div>
          </div>
          <div className="legal">
            {Object.keys(pages)
              .slice(2)
              .map((slug) => (
                <Link key={slug} href={"/" + slug}>
                  {pages[slug].title}
                </Link>
              ))}
          </div>
          <p className="fine">
            © {new Date().getFullYear()} CareRoots. We coordinate planned visits. Only qualified
            healthcare professionals provide medical advice, diagnosis and treatment. For emergencies,
            contact local emergency services.
          </p>
        </div>
      </footer>
    </>
  )
}
