import type { NextConfig } from "next"

const config: NextConfig = {
  devIndicators: false,
  distDir: process.env.CARE_E2E === "1" ? ".next-e2e" : ".next",
  poweredByHeader: false,
  outputFileTracingIncludes: { "/*": ["./certs/supabase-ca.crt"] },
  outputFileTracingExcludes: { "/*": ["./.data/**/*", "./.env*", "./supabase/.temp/**/*"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy",
            value:
              "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; font-src 'self'",
          },
        ],
      },
    ]
  },
}
export default config
