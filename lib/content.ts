import { db } from "./db"
import { articles, pages } from "./copy"
export function content() {
  const data = { ...pages, ...articles }
  for (const row of db().prepare("SELECT * FROM content").all())
    data[String(row.slug)] = { title: String(row.title), body: String(row.body) }
  return data
}
