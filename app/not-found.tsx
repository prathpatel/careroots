import Link from "next/link"
export default function NotFound() {
  return (
    <main className="wrap block prose">
      <h1>Page unavailable</h1>
      <p>This page or provider profile is no longer available.</p>
      <Link className="btn" href="/">
        Back to CareRoots
      </Link>
    </main>
  )
}
