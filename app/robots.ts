import type { MetadataRoute } from "next"
export default function robots(): MetadataRoute.Robots {
  if (process.env.NODE_ENV !== "production" || !process.env.SITE_URL)
    return { rules: { userAgent: "*", disallow: "/" } }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/plan"] },
    sitemap: process.env.SITE_URL + "/sitemap.xml",
  }
}
