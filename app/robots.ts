import type { MetadataRoute } from "next"
import { allowIndexing } from "@/lib/site"
export default function robots(): MetadataRoute.Robots {
  if (!allowIndexing) return { rules: { userAgent: "*", disallow: "/" } }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/plan"] },
    sitemap: process.env.SITE_URL + "/sitemap.xml",
  }
}
