import type { MetadataRoute } from "next"
import { directory } from "@/lib/db"
import { allowIndexing } from "@/lib/site"
import { providerPath } from "@/lib/model"
import { pages, articles } from "@/lib/copy"
export const dynamic = "force-dynamic"
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL
  if (!base || !allowIndexing) return []
  const { providers, services } = await directory()
  return [
    "/",
    "/doctors",
    "/hospitals",
    "/specialties",
    "/how-it-works",
    "/compare-costs",
    "/pricing",
    "/faqs",
    "/contact",
    "/blog",
    ...Object.keys(pages).map((s) => "/" + s),
    ...Object.keys(articles).map((s) => "/blog/" + s),
    ...providers.map(providerPath),
    ...services.map((s) => "/specialties/" + s.slug),
  ].map((path) => ({ url: base + path }))
}
