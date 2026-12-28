import { cache } from "react"
import { db } from "./db"
import { articles, pages } from "./copy"
export const content = cache(async () => {
  const data = { ...pages, ...articles }
  for (const { slug, title, body } of await db().content.findMany()) data[slug] = { title, body }
  return data
})
