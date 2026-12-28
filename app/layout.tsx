import type { Metadata } from "next"
import "@fontsource-variable/inter"
import "@fontsource-variable/manrope"
import "./globals.css"

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "CareRoots | Healthcare in Gujarat for NRIs", template: "%s | CareRoots" },
  description:
    "Plan healthcare visits in Gujarat for yourself or your family. Find doctors, explore hospitals and request personal coordination from abroad.",
  robots:
    process.env.SITE_URL && process.env.NODE_ENV === "production"
      ? undefined
      : { index: false, follow: false },
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
