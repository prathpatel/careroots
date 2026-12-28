# CareRoots | Product requirements

## 01 / Launch scope

> Help overseas Indians plan a healthcare visit in Gujarat, compare practical options and reach a coordinator who can follow the request through to closure.

### Decision for this release

The first release is a local working MVP. It supports an English public website, two searchable directories, structured visit enquiries and a staff workspace. Real patient intake is closed in production by default. The working brand, provider network, service terms and operating model need owner approval.

### People and outcomes

- **Visitor abroad.** Find a relevant provider by city and specialty, see the basis for a listing, request a call in a preferred time window and keep a reference.
- **Family member.** Ask about logistics using personal contact details. Obtain the patient's permission separately before discussing a relative's care.
- **Coordinator.** See assigned cases, check the preferred contact channel and local time, update the stage and schedule the next action.
- **Administrator.** Own the unassigned queue, review profiles and publication evidence, correct public content and inspect the activity history.

### Product boundaries

A request creates no appointment, medical recommendation or treatment contract. Only qualified healthcare professionals make clinical decisions. No records, prescriptions, free-text medical histories, payment cards, referral ranking or AI recommendations enter this release.

### Pilot measures

Measure by week and exclude synthetic data. Count received references, the share reaching first contact, median time to first contact, open cases past their next action and the share progressing to visit coordination. Define the response target with the staffing lead before making a public promise. Use aggregate reports and suppress small groups. Reporting remains planned.

## 02 / Public experience

> A visitor can start with a city, specialty or provider and reach the same consented enquiry flow. Empty results offer a way to change the search or ask for help.

### Page inventory and acceptance

- **P01 | /** The header, hero, search, provider checks, specialties, process, featured hospitals and doctors, family support, cost guidance, packages, FAQ, final invitation and policy footer appear in reading order. Hide unavailable provider groups. No fictional testimonials.
- **P02 | /doctors and /hospitals** Finder switches directory, suggests specialties and submits q and city. Filter by specialty, language, consultation mode, availability and review status. Doctor filters add affiliation and qualifications. Results show the applied count. Clear all restores the directory.
- **P03 | /doctors/[slug] and /hospitals/[slug]** Show location, services, profile, contact information where available, languages, fees or estimate request, review source and date. Link associated providers. Only the selected provider and valid services carry into /plan. Expired or inactive profiles fail closed.
- **P04 | /specialties and /specialties/[slug]** Render only services represented in the directory. Present a visit overview, questions for the clinician, follow-up considerations, relevant providers and consultation request. Clinical education requires separate review.
- **P05 | /how-it-works, /pricing and /compare-costs** Explain steps, quote-based packages, separate provider and coordination fees, inclusions, exclusions, recovery planning, cancellation and follow-up. No invented prices, outcome claims or savings percentages.
- **P06 | /about, /contact, /faqs, /blog and /blog/[slug]** Describe coordination boundaries. Offer an enquiry, configured contact channels and original guides on Gujarat visits, parents and dental planning. FAQ controls must work by keyboard.
- **P07 | Policy routes** /privacy, /terms, /disclaimer, /refunds, /grievances, /disclosure, /retention and /verification need approved text, ownership, effective dates and a working escalation route before launch.

### Shared design and discovery

Use an accessible mobile menu, labelled fields, visible focus and clear errors. Manrope headings and Inter body type use navy and teal with mint backgrounds and a sand accent. Check keyboard and screen-reader navigation, contrast, responsive images and loading performance. Publish canonical URLs, metadata, organisation data, /robots.txt and /sitemap.xml using the approved domain.

## 03 / Enquiry and coordination

> A successful submission means the request and consent were stored together. A notification failure must never make an accepted enquiry disappear from the staff inbox.

### E01 | Visit form at /plan

Capture the requester's full name, country of residence, email, optional phone with international dialling code, language, local time window, browser time zone, contact channel, preferred city, service and optional arrival date. Phone is required for a callback. English, Gujarati and Hindi are contact preferences. A named provider must match both the selected city and service.

Provide an unchecked consent box, a linked privacy notice, a clear warning about sensitive information and an emergency notice. Require a valid future or current arrival date in India if provided. Permit an undecided service and an open city for general enquiries. Preserve input after validation failure.

### E02 | POST /api/enquiries

Accept same-origin application/json with a declared length up to 8,192 bytes. The strict schema in lib/enquiry.ts rejects unknown keys, invalid values, missing consent and a filled website honeypot. Include a client UUID requestId and the exact consentVersion. Current intake limits are 20 requests per minute per configured bucket. The proxy must overwrite X-Real-IP before IP-based limiting is enabled.

- **201 / 200** Return only a CR- reference with twelve hexadecimal characters. An identical retry under the same request ID returns the original reference.
- **403 / 409** Reject an unexpected origin or reuse of a request ID with changed details.
- **413 / 415 / 422** Reject invalid size, unsupported media type or invalid fields. No enquiry is created.
- **429 / 503** Ask the visitor to wait or state that intake is closed. Never promise a callback after a failed write.

### E03 | Manual journey

New, Contacted, Comparing options, Coordinating visit, Follow-up and Closed are manually selected stages. Withdrawn is terminal and clears the next action. The administrator assigns an owner. A coordinator may update only assigned cases. Concurrent changes require reopening the latest version. Staff should confirm identity before discussing details and record any sharing permission separately through an approved process.

## 04 / Staff workspace and evidence

> Staff use /admin. The inbox lists only references and coordination metadata. Opening an enquiry is a distinct, logged action.

### A01 | Identity and authority

Staff accounts are provisioned outside the public app. Sign-in requires a password and authenticator code. Use random server-side sessions with an HTTP-only, strict same-site cookie and a 30-minute expiry. Production cookies require HTTPS. Restrict coordinators to their assigned enquiries on both read and write. Keep credential management, publishing, email retry and audit access with administrators.

### A02 | Server actions

- **login and logout** Validate a password and time-based code, rate-limit attempts, reject code reuse and revoke the stored session on sign-out.
- **updateCase** Accept reference, expected version, stage, next action date and, for administrators, staff username. Reject unassigned access and stale writes.
- **saveProvider** Require doctor or hospital, name, city, services, biography, languages, qualifications or facilities and consultation options. Save draft, publish or deactivate. Require evidence, reviewer confirmation, an identifier, HTTPS source, current review dates and the appropriate affiliation or facility contact before publication.
- **saveContent** Publish plain-text edits to existing guides and information pages. Require an approved slug, title and body. Add an independent review history before publishing regulated copy.
- **retry** Request another staff alert for queued or failed mail. Never send the enquiry payload. An administrator checks the queue manually if delivery fails.

### A03 | Review policy

Check the issuing register, current affiliation, permission to list, applicable facility authorisation, services, fees and expiry. A facility identity check grants no accreditation badge. Verify a separate issuing body, scope, site and expiry before showing any accreditation. Obtain authorised photographs and rights to use them. Suppress unverified claims.

In the preview, fictional profiles carry example labels, stay outside the editable table and never appear in production. When a live review expires, remove the profile from public listings, profile routes, relevant specialty pages and the sitemap. The application cannot verify the truth of evidence entered by staff.

## 05 / Data and security

> The Next.js application uses Prisma and PostgreSQL. Development and browser tests use isolated local databases. The production configuration connects to a private schema in Supabase Mumbai. Real intake remains closed.

### D01 | Current schema

- **Enquiries and consent.** enquiries stores a unique request ID, digest, public reference, contact and visit fields and optional provider link. consents keeps the accepted text, version and time plus a separate withdrawal record if needed.
- **Coordination.** patient_cases tracks stage, owner, next action and version. case_history keeps every version. notifications tracks delivery and attempts. The initial write includes an audit event.
- **Directory.** providers holds shared details. doctors and hospitals link through doctor_hospitals. Each has a specialty join table. provider_checks records the reviewer, identifier, source and expiry. cities and specialties supply lookup keys.
- **Content and audit.** website_content stores approved page overrides. service_packages supplies public offers. audit_logs stores actor, action, time and subject. Keep contact details and medical information out of event descriptions.
- **Access.** users holds password hashes and encrypted authenticator seeds. staff_profiles links roles to usernames. sessions records token digests and expiry. limits counts requests. The restricted runtime role cannot edit staff credentials or overwrite history.

### D02 | Before live processing

Use managed identity or reviewed equivalent controls with recovery, key rotation, revocation and least privilege. Require encrypted transport, encrypted persistent storage, protected backups, tested restore, controlled secrets and private network boundaries. Review session controls against the [OWASP session management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

Define retention and deletion by data class, identity verification for requests, consent withdrawal, legal holds and backup expiry. Redact analytics, exceptions and access logs, including search terms, provider selections and case references. No ad pixels, replay or patient data in unapproved services.

For a suspected incident, isolate affected access, preserve evidence, notify the designated incident lead, assess scope and reporting duties with counsel, restore from trusted state and verify recovery. Assign a named on-call owner and rehearse the process.

## 06 / Clinical and legal review

> These are product and operational decisions for qualified reviewers. The local build does not establish compliance, accreditation, empanelment or a clinical partnership.

### Facilitator responsibilities

The [NABH Medical Value Travel Facilitator programme](https://nabh.co/programmes/medical-value-travel-facilitator-mvtf-empanelment-programme/) provides a basis for assessing governance, procedures and the coordination of international patient services. Obtain the full applicable standards and confirm eligibility with NABH. Map each requirement to an owner, policy, evidence and review date.

Start the assessment with registration, provider selection, quotes, complaints, privacy, patient communication and internal audit. Use the [second-edition standards material](https://portal.nabh.co/images/Standards/MVTF%20Standards%202nd%20Edition.pdf) to prepare evidence. Confirm the applicable edition before applying. Never display an empanelment claim without documented approval.

### Business model and data processing

The [NMC ethics code, section 6.4](https://oldnmc.nmc.org.in/rules-regulations/code-of-medical-ethics-regulations-2002/) addresses physician referral commissions. Exclude referral incentives from the proposed model. Obtain counsel's advice on applicable professional rules, service fees, provider contracts, advertising and conflict disclosures.

The [MeitY commencement notification](https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf) sets different commencement periods for provisions of India's Digital Personal Data Protection Act. Before opening intake, review current requirements, rules, amendments and other applicable regimes. Document purposes, vendor locations, cross-border transfers, notices, rights handling, children and representatives, retention and breach procedures.

### Continuity of care

The [CDC Yellow Book guidance on medical tourism](https://www.cdc.gov/yellow-book/hcp/health-care-abroad/medical-tourism.html) highlights planning for complications and follow-up. Before confirming a journey, require the treating team to identify a clinical contact, handoff to the patient's usual clinician, records transfer method and follow-up arrangements. Ask the clinician to assess travel timing.

Urgent concerns go to local emergency services. Staff do not triage, diagnose or give clinical instructions. For a reported complication, follow the approved escalation procedure, route to the responsible clinician, confirm receipt and escalate failed handoffs to the clinical lead.

## 07 / Release gates

> Every item needs an accountable owner and evidence of completion. Automated checks cover software behaviour only. No production approval has been recorded.

### Business and clinical owners

- [ ] 01. Clear the brand and domain.
- [ ] 02. Complete relevant registrations.
- [ ] 03. Sign provider agreements for each launch city and service.
- [ ] 04. Approve packages, compensation, cancellation and refund terms.
- [ ] 05. Appoint qualified legal and clinical oversight.

### Product and engineering

- [ ] 06. Accept responsive public pages and accessibility checks.
- [ ] 07. Verify every published doctor, facility and claim.
- [ ] 08. Accept the enquiry form, assignment and staff workflows.
- [ ] 09. Test email, support contacts and WhatsApp with approved accounts.
- [ ] 10. Check the deployed site for test data and unsupported endorsements.

### Privacy and security

- [ ] 11. Publish approved, dated policies and named escalation contacts.
- [ ] 12. Validate consent, permissions, access, retention and erasure.
- [ ] 13. Complete independent security testing and dependency review.
- [ ] 14. Enable monitored backups, operational alerts and audit protection.
- [ ] 15. Rehearse security incidents and clinical escalation.

### Deployment and operations

- [ ] 16. Separate production configuration, accounts, keys and data.
- [ ] 17. Verify domain routing, HTTPS and proxy controls.
- [ ] 18. Check real phones, tablets, desktops and assistive technology.
- [ ] 19. Run an authorised end-to-end enquiry through live channels.
- [ ] 20. Validate canonical URLs, Search Console and approved analytics.
- [ ] 21. Exercise rollback, restore and notification recovery.
- [ ] 22. Name owners and backups for the enquiry queue.
- [ ] 23. Set hours and response commitments by time zone.
- [ ] 24. Train staff on privacy, identity checks and escalation.
- [ ] 25. Complete a controlled pilot after the relevant approvals.
- [ ] 26. Rehearse complaint intake, resolution and communication.

## 08 / Acceptance and later phases

> Release Phase 1 only after a controlled pilot. Validate demand and coordination capacity before adding payments, records or hospital integrations.

### Automated acceptance in tests/flows.spec.ts

- **T01** Search for dental care in Vadodara, open a profile, submit a consented enquiry and assign it. Confirm access changes, reject stale updates, inspect audit history and sign out.
- **T02** Use the mobile menu, switch to hospitals, filter by city, handle an empty result and clear filters.
- **T03** Reject missing consent, invalid dates, bot input, unsupported fields, unknown providers and missing callback numbers. Retry without creating a duplicate.
- **T04** Keep missing evidence in draft, publish a reviewed test entry, remove it and edit an information page.
- **T05** Check 13 routes for horizontal overflow from 320 to 1440 pixels. Verify browser errors separately from visual review.
- **T06** Start the production build with an empty database. Confirm example doctors are absent and the intake page and submission endpoint stay closed.

### Phase 2 | Patient platform

Proposed /patient routes cover dashboard, profile, care plan, travel, appointments, records, estimates, messages, follow-ups, payments, notifications, family permissions, complaints and account rights. Require authenticated ownership checks, consented delegation with revocation and secure recovery. Store documents privately with malware scanning and short-lived authorised downloads. Use hosted checkout with verified payment notifications.

Compare two or three provider-issued estimates in patient-selected order. Show affiliations, qualifications, accreditation evidence, availability, exclusions, clinician-led recovery requirements, follow-up, cancellation, logistics and comparable currency totals. Never treat missing amounts as zero.

### Phase 3 | Provider platform and scale

Proposed /provider routes cover onboarding, credentials, profile, availability, authorised enquiries, appointments, estimates, reports, notifications and follow-up. Every access requires a valid grant for that case and purpose. Add hospital integrations, full Gujarati and Hindi localisation, memberships and automation after operating review. Mobile applications and recommendation engines are outside the current build.
