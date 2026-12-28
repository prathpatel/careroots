// Public review uses the hosted directory. Only local development includes fixtures.
export const sitePreview = process.env.NODE_ENV === "production" && process.env.SITE_PREVIEW === "true"
export const allowIndexing =
  process.env.NODE_ENV === "production" && !sitePreview && !!process.env.SITE_URL?.startsWith("https://")
