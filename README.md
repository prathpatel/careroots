# CareRoots

An English-language Gujarat healthcare coordination MVP for Indians living abroad. CareRoots is a working brand. Use synthetic information only. The preview accepts local test enquiries and includes fictional profiles. The production build starts with no example providers and intake closed.

[Product requirements and release criteria](docs/PRD.md) · [Review PDF](output/pdf/CareRoots-PRD.pdf) · [Image provenance](docs/photography.md)

## Run locally

Use Node.js 24, npm and PostgreSQL server tools including pg_config, initdb and pg_ctl. The local setup was tested with PostgreSQL 18 on Linux. Set PG_BIN to the PostgreSQL bin folder if pg_config is unavailable.

```sh
npm ci
npm run db:local
npm run dev
```

The setup command starts a separate loopback PostgreSQL cluster on port 54329, applies pending migrations, and creates a private `.env.development.local`. Existing cluster data is reused. After restarting your machine, run `npm run db:local` again. Use `npm run db:stop` to stop that cluster. No system cluster is modified.

Open [the preview](http://127.0.0.1:3000). Search for dental care in Vadodara, choose an example provider, then request a consultation using fictional details. Keep the reference. No email is sent in development.

### Staff access

From another terminal in the same directory, create separate local accounts. There are no default credentials. Each command prints a randomly generated password and authenticator setup key once. Store the password privately and enrol the key in a TOTP app. Do not paste either into chat. Usernames must start with a lowercase letter and contain 3 to 31 lowercase letters, digits or hyphens. Existing accounts are never overwritten.

```sh
npm run staff:add -- manager admin
npm run staff:add -- coordinator coordinator
```

At [the staff workspace](http://127.0.0.1:3000/admin), sign in as manager, open the reference and assign it to the coordinator. The coordinator sees assigned cases only. A stale update is refused. Withdrawing consent ends coordination for that request. It does not erase the data.

An administrator can edit guide and policy text, record a provider review and change publication status. Development fixtures remain read-only. A publication request without all evidence saves as a draft. Published provider details, including source and identifier, are public. Use public registry links only. Verify services, address, fees, qualifications, limitations, language, permission to list and the underlying source independently.

## Verify

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

The test suite uses ports 3101 and 3102, two disposable PostgreSQL databases on port 54330 and the preceding production build. Set `CHROMIUM_BIN` to an installed compatible Chromium executable if required. The tests create disposable staff credentials and synthetic cases. They never use the local staff directory. Run `npm run format` to format source.

## Supabase and Prisma

The production build uses the CareRoots Supabase project in Mumbai. In the [Supabase dashboard](https://supabase.com/dashboard/project/vzvyehimhfnaladegthm/editor), select the **care** schema. The application uses a server-side Prisma client and PostgreSQL driver. No Supabase Data API keys are required. The prior SQLite file is retained locally and is no longer read. No enquiries, staff accounts, content overrides or provider records existed to import.

- [Prisma schema](prisma/schema.prisma) defines 22 application tables. [Initial migration](prisma/migrations/20261228000000_initial/migration.sql) seeds the roles, cities, specialty labels and service packages. Example providers are injected only during development.
- The private schema excludes Supabase browser roles. The server login `careroots_app` can manage the application records it needs. It has no schema creation privileges and cannot update staff credentials or rewrite existing consent, history or audit rows. See [grants](scripts/grants.mjs). The application enforces per-case access.
- The restricted runtime URL uses the [transaction pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) on port 6543. The migration account uses the session pooler on 5432. Both use the public Supabase CA certificate in `certs/supabase-ca.crt` for [TLS certificate and hostname validation](https://supabase.com/docs/guides/platform/ssl-enforcement). Renew the CA before expiry or provider rotation.
- Prisma runs during installation and production builds. Use `npm run db:status` to inspect the configured migration target. Use `npm run db:deploy` for reviewed, pending migrations and role grants. This command targets the hosted database if the private migration environment is installed. Avoid migration reset or schema push on the hosted project.
- `npm run db:check` checks the restricted login, grants, reference counts and rollback through the production URL. It creates no persistent enquiry or staff data.

### Private configuration on this machine

The ignored file `.env.production.local` contains the restricted DATABASE_URL, STAFF_ENCRYPTION_KEY and the disabled intake switch. Keep the encryption key stable. Losing it prevents decryption of enrolled authenticator seeds. Back up secrets separately in an approved password manager. The Git-ignored `.data/migration.env` contains the privileged DIRECT_URL. Restrict this to trusted migration and provisioning environments. Do not deploy this file to your web host. Never share these values in chat, logs, source control or NEXT_PUBLIC variables.

For production-mode staff provisioning, run `npm run staff:add -- username admin production` from a trusted terminal with both files available. Use an individual username. This inserts a real staff identity. Enrol the authenticator privately. Staff authentication remains application-managed with MFA. No default hosted staff accounts are created.

### Public preview on Vercel

[CareRoots](https://careroots.vercel.app) was published from this workspace using the Vercel CLI to the `care-roots/careroots` project. The first deployment used Node 24 and Mumbai functions. GitHub auto-deploy was not configured. For approved updates, check the project, review `vercel deploy --prod --dry`, then publish with `vercel deploy --prod --scope care-roots`. Changes to hosted environment variables require a new deployment.

Keep the restricted `DATABASE_URL` and the existing `STAFF_ENCRYPTION_KEY` in production-only secrets. The preview uses `SITE_URL=https://careroots.vercel.app`, `SITE_PREVIEW=true` and `ENABLE_INTAKE=false`. It uses the hosted directory and shows a notice. Search engines are asked to skip the site. Anyone with the URL can view public pages.

Before launching commercially, confirm an appropriate hosting plan and complete the release checks in the PRD. Set `SITE_PREVIEW=false` only when the pages are ready for indexing. Intake requires a separate decision to set `ENABLE_INTAKE=true`. After deployment, verify the public domain, directory and enquiry status.

### Hosting requirements

Use `npm run build` and `npm start` for a local production-mode check with Supabase. This does not publish the site. For hosting, inject production secrets using the host's secret manager, supply an approved HTTPS SITE_URL without a trailing slash, and package the certificate. Never point development or tests at the hosted database.

- Review [.env.example](.env.example) for optional contact and mail configuration. Only enable TRUST_PROXY when an approved proxy overwrites X-Real-IP and direct traffic is blocked. Otherwise intake uses a shared rate bucket.
- Keep ENABLE_INTAKE false until the launch checks in the PRD are complete. The public intake also requires an HTTPS SITE_URL. Configure and test backups, restores, staff recovery, consent handling, monitoring and retention before handling real enquiries.
- Production email uses generic staff alerts with no patient details. Failed alerts can be retried from the admin view. Confirm delivery and monitor interrupted sends before launch. Records, patient logins, payments and provider access remain outside this build.
