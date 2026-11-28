# CaseSaathi — Architecture

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 0 — Discovery and Research
**Date:** 29 November 2026 (IST)
**Status:** Architecture decision record for Phase 0. Nothing in this document claims a live system exists. No code has been written, tested live, or deployed under this architecture yet.

---

## 1. Honest statement about THIS environment

This is the most important section of this document. Read it before anything else.

**The build produced in this environment is a hosted web app (artifact fullstack) with its own storage and server.** It is **not** Next.js + Prisma + PostgreSQL + Firebase on Vercel out of the box.

That means:

| Brief's target stack | What the build in this environment actually is |
|---|---|
| Next.js App Router, TypeScript strict, Tailwind | A hosted fullstack web artifact with its own frontend/server/storage. The UI, routes, and server actions are defined by the artifact platform, not by a Next.js project you can `npm run dev` on. |
| PostgreSQL + Prisma ORM, migrations from `schema.sql` | **BLOCKED.** No `schema.sql` was supplied. No tables, Prisma models, or migrations exist. The artifact's own storage is used for the demo; it is not PostgreSQL and must not be presented as such. |
| Firebase Auth / Indian SMS OTP provider | **Not connected.** Phone + OTP authentication in the artifact is simulated unless a real provider is wired with a real account and token. No OTP is sent to a real phone in the demo. |
| Firebase Storage / AWS S3, signed URLs | **Not connected.** Evidence uploads in the demo are stored in the artifact's storage, not in a private S3/Firebase bucket with signed URLs. |
| Claude / OpenAI API for narrative rewriting | **Not connected by default.** Narrative rewriting in the demo is deterministic/template-based unless a real API key is supplied as a server-side secret. No key is stored in this repo. |
| Vercel Cron / Web Push notifications | **Not available as a live scheduler here.** Reminders in the demo are computed and displayed in-app; no push notification is actually delivered. A real scheduler needs a real host. |
| Vercel hosting, managed PostgreSQL | **Not deployed.** The artifact is hosted by the platform that built it. That is the only hosting that exists. |

**Rule for every future delivery:** name the form in the first sentence — demo, prototype, simulation, or live. Never call a build ready, live, connected, or working in an outside app when only a simulated screen inside the build exists. A code check is a code check; live-tested means the real action ran.

## 2. Intended production target (from the brief)

The production target, unchanged from the brief, is:

- **Frontend:** Next.js (App Router), TypeScript strict, Tailwind CSS, accessible components, mobile-first.
- **PWA:** maintained Workbox-compatible service worker, Web App Manifest, offline fallback, installability, IndexedDB for offline draft persistence, network-aware sync, background sync where supported.
- **Backend:** Next.js server API routes, TypeScript, server-side validation, structured errors, rate limiting. No separate Python backend unless a documented architectural benefit exists.
- **Database:** PostgreSQL, Prisma ORM, schema derived strictly from the supplied `schema.sql`. Explicit transactions, referential integrity.
- **Auth:** phone + OTP (Firebase Auth or a verified Indian SMS provider), rate limiting, OTP expiry, abuse protection.
- **File storage:** private Firebase Storage or AWS S3, signed upload/download URLs, validated file types, size restrictions, evidence metadata persistence.
- **AI:** Claude or OpenAI API, LLM used **exclusively** for narrative rewriting; structured document fields generated deterministically.
- **Notifications:** Web Push API, Vercel Cron or a reliable scheduler, retry handling, duplicate prevention.
- **Hosting:** Vercel, managed PostgreSQL, private object storage, secure environment variables.

Use maintained, compatible package versions; verify current documentation before installing major dependencies. Any deviation from this stack must be recorded as an Architecture Decision Record (ADR) in `docs/DECISIONS/` with the compatibility or reliability reason.

## 3. Demo-vs-live mapping

For each capability, what works inside the artifact build vs what still needs a real account, token, or server:

| Capability | Inside the build (demo) | Outside step still needed for live |
|---|---|---|
| Onboarding / phone + OTP | Simulated phone + OTP screens; session held in-app | Real Firebase Auth / SMS provider account, API keys as server secrets, rate limiting, OTP expiry enforcement |
| Intake wizard, save/resume | Works in-app; drafts persist in artifact storage (IndexedDB-equivalent in the demo) | PostgreSQL + Prisma once `schema.sql` arrives; real IndexedDB sync design per `OFFLINE_SYNC_DESIGN.md` (to be written in Phase 1) |
| Fraud triage categories | Cards rendered from seeded data in the build | `fraud_categories` table from `schema.sql`, seeded from verified sources with provenance |
| Golden Hour actions | Static verified content + `tel:` links (1930, SBI/HDFC numbers only) | Per-bank numbers verified from each bank's own site before seeding |
| Document generation | Deterministic templates + narrative field; LLM step simulated or template-based | Real Claude/OpenAI key as a server-side secret; LLM receives narrative only (see §5) |
| Guided filing | Links to official channels; user records acknowledgement numbers manually | None for links — but no auto-submission ever; status is user-reported (no official API was found) |
| Case dashboard / timeline | Works in-app from stored cases | PostgreSQL tables (`fraud_cases`, `case_timeline`, `generated_documents`, `evidence`, `reminders`, `audit_log`) once `schema.sql` arrives |
| Reminders | Computed and shown in-app | Real scheduler (Vercel Cron or equivalent) + Web Push subscription + provider acknowledgement |
| Evidence uploads | Upload UI + metadata in artifact storage | Private S3/Firebase bucket, signed URLs, file-type/size validation server-side |
| English / Hindi | Locale files in the build | Verified translations reviewed by a Hindi reader before release |
| RB-IOS eligibility | Computed checklist in-app from user-entered dates | Same logic in production; no external RB-IOS API exists — eligibility is always computed, never fetched |

**Missing inputs that block any live claim:** `schema.sql`; a real SMS/OTP provider account; a real LLM API key; a real storage bucket; a real scheduler/host. None of these exist in this repo. Do not ask the user for a token until the live build starts, and never put a token in chat or code.

## 4. Module map (dependency order)

1. **Foundation** — project conventions, design tokens, API contracts, environment validation, linting, testing setup. (Phase 1)
2. **Auth** — phone + OTP (simulated in demo; real provider in production). (Phase 2)
3. **Home / Triage / Golden Hour** — schema-independent UI; content from the source register. (Phase 3)
4. **Intake + evidence + offline** — wizard, IndexedDB drafts, sync. (Phases 3–4)
5. **Documents** — deterministic templates, narrative-only LLM, versioning. (Phase 5)
6. **Filing + dashboard** — channels, acknowledgements, timeline. (Phase 6)
7. **Reminders + education** — scheduler, Know Your Rights, advisories. (Phase 7)
8. **Review + deployment** — security audit, domain review, E2E, performance, accessibility, deployment verification. (Phases 8–9)

Each module is implemented one independently testable piece at a time, with frontend, backend, validation, loading states, error handling, and tests — or it is not accepted.

## 5. Document-generation pipeline (architecture)

1. Load the relevant deterministic template (bank letter / cybercrime draft / 1930 talking points).
2. Retrieve validated structured case information from the case record.
3. Rewrite `narrative_raw` **only** through the server-side LLM integration. The LLM receives the raw narrative and nothing else — no amounts, UTRs, beneficiary data, or statutory mappings.
4. Insert the rewritten narrative into the template.
5. Validate required placeholders; highlight missing information.
6. Present all documents for user review.
7. Persist the documents; every saved edit increments `content_version`; keep versioned history.

Never permit an incomplete mandatory document to be marked ready for filing. No template may promise recovery, a hold, or a refund.

## 6. Security architecture (summary)

Full threat model: `docs/SECURITY_THREAT_MODEL.md` (to be written in Phase 1; the threat-model outline is in the security-privacy-engineering skill).

- Application-layer authenticated encryption (AES-256-GCM or documented equivalent) for UTR and beneficiary information; versioned encryption metadata; secure environment key management.
- Field-level access control; strict API validation; CSRF protections where applicable; authentication rate limits.
- Private evidence storage; signed storage URLs; safe upload validation.
- Secure session management; audit logging that records events **without** copying sensitive field contents; sensitive-data log redaction.
- Never store full bank account numbers. Never expose API secrets to the browser. Never place secrets in `NEXT_PUBLIC` variables. Never log UTRs, beneficiary identifiers, account information, OTPs, or authentication secrets.
- Dependency vulnerability checks on every release.
- Documented retention and account-deletion procedures.

## 7. Data principles

- **Source-verified lookup data only.** A bank record may only be marked `verified` with a `source_url` and `verified_on` date from that bank's own site; otherwise `verification_status = unverified` and the app shows the safe fallback. Only SBI and HDFC numbers are verified as of 29 Nov 2026 IST.
- **Configurable channels, not hard-coded text.** Every complaint channel is a record with: name, route type (`bank` / `upi_help_in_app` / `cybercrime_portal` / `rbi_ombudsman` / `police_fir`), official URL / phone, eligibility gate (for RB-IOS), what the user must have ready, what acknowledgement they receive, and `source_url` + `verified_on` for every factual claim.
- **Reminders are typed.** `reminder_type = product_follow_up` (7/3/10-day defaults) vs `reminder_type = regulatory_window` (RB-IOS 30/90-day window only). Never present a product reminder as a regulatory deadline.
- **No invented fields.** Until `schema.sql` arrives, no table, column, type, constraint, or index is designed. See `DATABASE_DESIGN.md`.

## 8. Decisions recorded in Phase 0

| # | Decision | Rationale | Status |
|---|---|---|---|
| ADR-001 | No database design until `schema.sql` is supplied | Brief §6 is absolute: do not invent fields, relationships, constraints, or types | Binding; blocks Phase 2 |
| ADR-002 | No three-submissions model | Verified: bank is the substantive route for fraud; UPI HELP is pending/failed/merchant only; NPCI/UDIR/URCS is a back-end mechanism, not a user filing (S5, S6, S8) | Binding |
| ADR-003 | RB-IOS is a gated checklist, not an automatic step | Verified: bank-first + 30-day/longer-timeline + 90-day window + covered-entity test (S9, FAQ Q16/Q17) | Binding |
| ADR-004 | 7/3/10-day reminders are product recommendations | No official source states them as regulatory deadlines | Binding |
| ADR-005 | Bank directory seeds only SBI + HDFC as verified | Only those two were verified on their own sites (S14, S15); all others unverified | Binding |
| ADR-006 | No statutory section numbers in documents | IT Act 66/66C/66D, BNS/BNSS sections not verified on an official source | Binding |
| ADR-007 | Demo-vs-live honesty in every delivery | Prior project lesson (Exam Prep Telegram Bot): a simulated screen was once presented as live; corrected the same day. This project states the form first, always. | Binding |
| ADR-008 | Production target stack is Next.js + Prisma + Postgres on Vercel; this environment's build is an artifact fullstack | The brief's stack cannot be produced verbatim by this environment; the gap is documented here rather than hidden | Binding |

## 9. What Phase 1 may and may not do

- **May:** schema-independent UI scaffolding, design tokens, API contracts, skills, agent definitions, threat-model draft, document templates (structure only, no invented fields), localisation scaffolding, test harness.
- **May not:** design tables/fields/Prisma models, write migrations, seed any bank number beyond SBI/HDFC as verified, present any screen as live or connected, or claim a deployment exists.
