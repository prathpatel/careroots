# CareRoots

An English-language Gujarat healthcare coordination MVP for Indians living abroad. CareRoots is a working brand. Use synthetic information only. The preview accepts local test enquiries and includes fictional profiles. The production build starts with no example providers and intake closed.

[Product requirements and release criteria](docs/PRD.md) · [Review PDF](output/pdf/CareRoots-PRD.pdf) · [Image provenance](docs/photography.md)

## Run locally

Use Node.js 24 with npm. From the project root run the following.

```sh
npm ci
npm run dev
```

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

The test suite uses ports 3101 and 3102, a temporary data folder, and the preceding production build. Set `CHROMIUM_BIN` to an installed compatible Chromium executable if required. The tests create disposable staff credentials and synthetic cases. They never use the local staff directory. Run `npm run format` to format source.

## Configuration and limits

- Next.js App Router and React render the public pages. Fonts are bundled locally. SQLite uses the Node runtime and private persistent disk. This is a single-instance prototype. Do not deploy it on ephemeral serverless storage or share its database across replicas.
- The preview accepts JSON only from its own localhost or 127.0.0.1 origin. Keep it on loopback. Contact preferences include Gujarati and Hindi. UI translation and actual language staffing are separate work.
- Configuration is documented in [.env.example](.env.example). With an approved public number, the contact page links to WhatsApp without transmitting any form values. A contact email adds an email link. No address or number is invented.
- Production uses separate `care.sqlite` and `staff-production` files. A production-mode account requires passing `production` after the role in the setup command. The default preview uses `preview.sqlite` and `staff-preview`. Do not copy test data or credentials across environments. Keep the entire data directory private and outside the web root. Files contain sensitive information. This version does not encrypt SQLite or stored TOTP seeds at the application layer.
- With reviewed infrastructure, the production form requires both `ENABLE_INTAKE=true` and an HTTPS `SITE_URL`. Set the canonical URL at build and runtime. Site indexing is disabled by default. Only enable `TRUST_PROXY` if the trusted proxy overwrites the client IP header and direct traffic is blocked. Otherwise intake uses one shared rate bucket.
- Configuring all three mail variables enables generic staff-only Resend notifications after commit in production. Failed or queued items can be retried in the administrator case view. The dashboard is the source of truth. Delivery, dropped workers, stuck sending states and vendor approval require operational checks.
- `npm start` serves the production build locally after `npm run build`. Keep live intake closed until the release gates in the PRD are resolved, including approved policies, provider agreements, identity and key management, data protection, monitoring, backups and independent testing. No clinical documents, payments, patient accounts or provider access are supported.
