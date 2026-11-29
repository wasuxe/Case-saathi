# CaseSaathi — Implementation Plan

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 0 complete; Phase 1 complete (this document). Phases 2–9 planned, not started.
**Date:** 29 November 2026 (IST)
**Research source:** `~/workspace/research_notes/casesaathi-phase0/report.md` (accessed 29 Nov 2026 IST)

---

## Phase 0 — Discovery and Research ✅ COMPLETE (pack only)

- Inspect repository and existing environment.
- Discover models and existing skills.
- Investigate official reporting procedures (1930 / NCRP, NPCI UPI grievance, bank grievance, RB-IOS 2026, statutory references, bank numbers).
- Identify the missing SQL dependency.
- Develop the product specification.
- Propose architecture.
- Produce this implementation plan.

### Phase 0 acceptance contract

**1. What was implemented**

- Phase 0 research report read in full (verified research, 29 Nov 2026 IST) — no re-research, no invented numbers, sections, timelines, or database fields.
- Phase 0 pack created at `~/workspace/casesaathi/`:
  - `docs/PRODUCT_SPEC.md` — product vision, boundary, 9 modules, verified-rules summary, reminders and RB-IOS gating, open items.
  - `docs/ARCHITECTURE.md` — honest demo-vs-live architecture for this environment, production target stack, demo-vs-live mapping, ADR-001 to ADR-008.
  - `docs/REGULATORY_SOURCE_REGISTER.md` — source register S1–S15 with URLs, dates accessed, findings, where used.
  - `docs/DATABASE_DESIGN.md` — **BLOCKED**; no schema designed; expected table names only; seed rule (SBI/HDFC only); verification checklist for when `schema.sql` arrives.
  - `docs/IMPLEMENTATION_PLAN.md` — this document.
  - Six project skills in `.agents/skills/<name>/SKILL.md`.
  - Five agent definitions in `.agents/agents/`.
  - `README.md`.

**2. Files created or changed**

See `README.md` for the full file list with byte sizes. All files are new; no existing files were changed. Research report at `~/workspace/research_notes/casesaathi-phase0/report.md` was read only, not modified.

**3. Architecture decisions**

- ADR-001: No database design until `schema.sql` is supplied.
- ADR-002: No three-submissions model (bank first; UPI HELP pending/failed/merchant only; NPCI is a back-end mechanism).
- ADR-003: RB-IOS is a gated eligibility checklist, not an automatic step.
- ADR-004: 7/3/10-day reminders are product recommendations, not regulatory deadlines.
- ADR-005: Bank directory seeds only SBI + HDFC as verified.
- ADR-006: No statutory section numbers in documents.
- ADR-007: Demo-vs-live honesty in every delivery (state the form first).
- ADR-008: Production target is Next.js + Prisma + Postgres on Vercel; this environment's build is an artifact fullstack — the gap is documented, not hidden.
- Full text in `docs/ARCHITECTURE.md` §8.

**4. Tests executed**

- None. Phase 0 is research and documentation; there is no code to test. No test run is claimed.
- Verification performed instead: the research report was read in full (including the final acceptance section); every phone number, statutory reference, timeline, and source URL in this pack was copied from that report, not from memory or re-search; the source register S1–S15 was copied with URLs and dates accessed (29 Nov 2026 IST) intact.

**5. Tests passed and failed**

- No tests run — not applicable. Nothing is passed, nothing is failed, nothing is claimed as tested live.

**6. Known issues**

- `schema.sql` was not supplied — database work is blocked (see `DATABASE_DESIGN.md`).
- Open research follow-ups (research report §7): NCRP acknowledgement prefixes / 24-hour rule; NCRP form flow; e-Zero FIR; "portal complaint is not an FIR" wording; RBI TAT Annex day-counts; liability caps; all non-SBI/HDFC bank numbers; IT Act / BNS / BNSS section numbers; RB-IOS 2021 reference in the 2019 TAT circular; MeitY's role (not a complaint channel).
- Cloudflare / artifact hosting limits and vendor pages were not re-checked in this pack — not in scope for Phase 0.

**7. Security implications**

- No code, no credentials, no keys, no user data in this pack. No secrets were created, pasted, or stored.
- Security rules are documented (encryption of UTR/beneficiary data, no full account numbers, no secrets in the browser, audit logging without sensitive contents) but **not implemented** — implementation is Phase 1–2 work and must be reviewed before acceptance.
- The pasted-key lesson from prior work applies: no API key is ever pasted in chat or committed to code; keys live only as server-side secrets when a live build starts.

**8. Remaining dependencies**

- `schema.sql` (user) — blocks all database work.
- Re-verification of S1–S15 URLs before any release.
- Resolution of the §7 open research items before the app states those facts.
- For any live build: SMS/OTP provider account, LLM API key, private storage bucket, scheduler/host — none exist yet; tokens only when the live build starts, never in chat.

**9. Next phase readiness**

- **Phase 1 readiness: PARTIAL — ready for schema-independent UI scaffolding only. NOT ready for database work.**
- Phase 1 may proceed with: project conventions, design tokens, API contracts (marked "pending schema confirmation" where they would imply a schema), skills/agents (done in this pack), threat-model draft, document template structures, localisation scaffolding, test harness.
- Phase 1 may **not** proceed with: table/field/Prisma design, migrations, seed scripts beyond the SBI/HDFC rule, or any claim of a live/connected system.
- Phase 2 is **blocked** until `schema.sql` arrives.

---

## Phase 1 — Architecture and Engineering Foundation ✅ COMPLETE

- Establish project conventions.
- Create custom skills (done in Phase 0 pack — validate with the skill validation command).
- Create specialist agents (done in Phase 0 pack).
- Define API contracts.
- Establish UI design tokens.
- Set up the Next.js application (production target) / artifact scaffolding (this environment) — with the demo-vs-live gap documented.
- Set up environment validation.
- Configure linting and testing.
- Draft `docs/SECURITY_THREAT_MODEL.md`, `docs/API_CONTRACTS.md`, `docs/DECISIONS/`.
- **Schema received 2026-11-29** (`schema.sql`, 230 lines): verify it against the Phase 0 expected tables, generate `prisma/schema.prisma` from it (unapplied), and record the critical flags in `DATABASE_DESIGN.md` and the Prisma header.

### Phase 1 acceptance contract

**1. What was implemented**

- `schema.sql` read in full (230 lines, 11,737 bytes, received 2026-11-29) and verified against the Phase 0 expected tables: **12 / 12 tables present, 0 missing, 0 extra**; 6 enums, 8 indexes, 13 foreign keys, 5 unique constraints, 97 columns inventoried.
- `prisma/schema.prisma` generated from the SQL — table/field/enum names preserved exactly, no renames, no redesigns. PostgreSQL provider, UUIDs via `dbgenerated("gen_random_uuid()")`, `TIMESTAMPTZ` → `DateTime`, `NUMERIC(12,2)` → `Decimal`, `JSONB` → `Json`. Header lists the mapping rules and all critical flags. **Unapplied: no migration run, no live PostgreSQL used.**
- `docs/API_CONTRACTS.md` — REST-style contracts for auth (phone OTP, provider TBD), cases/intake wizard, bank accounts, evidence (signed URLs), documents (generate/edit/version, narrative-only LLM), channels (file/acknowledge/status, RB-IOS gated), timeline/dashboard, reminders (product vs regulatory-window labelling), advisories/rights; error codes, rate limits, and the not-allowed list (no auto-submission, no scraping, no unofficial gov APIs).
- `docs/DESIGN_TOKENS.md` — calm, trustworthy, mobile-first tokens: deep-green primary + slate-blue secondary, light default / dark mode, type scale, 8-point spacing, radius/elevation, 44px minimum touch targets, focus states, status colours (draft/pending/filed/acknowledged/resolved/rejected, with `resolved_recovered` vs `resolved_unrecovered` kept distinct), English+Hindi, skeleton loaders, friendly errors. No oversized effects; mid-range Android budget.
- `docs/DATABASE_DESIGN.md` — status changed **BLOCKED → VERIFIED-WITH-FLAGS**; full verification checklist complete (except migration comparison and seeding, which need a live DB — Phase 2); critical flags F1–F8 in a prominent section.
- `docs/IMPLEMENTATION_PLAN.md` — this document, updated with the Phase 1 acceptance section below.

**2. Files created or changed**

- Created: `prisma/schema.prisma`; `docs/API_CONTRACTS.md`; `docs/DESIGN_TOKENS.md`.
- Changed: `docs/DATABASE_DESIGN.md` (rewritten: VERIFIED-WITH-FLAGS, full field inventory, flags F1–F8); `docs/IMPLEMENTATION_PLAN.md` (this section).
- Read only: `schema.sql`, `docs/PRODUCT_SPEC.md`, `docs/ARCHITECTURE.md`, `~/workspace/research_notes/casesaathi-phase0/report.md` (read in full).

**3. Architecture decisions**

- ADR-001 (Phase 0) is now discharged for design purposes: the schema arrived, so design from it is authorised — but the schema itself is **not** redesigned. Every flag that required an app-layer rule instead of a SQL change is recorded as F1–F8 in `DATABASE_DESIGN.md` and in the Prisma header, not silently fixed in the Prisma file.
- ADR-002/ADR-003/ADR-004/ADR-006 (Phase 0) are carried into the contracts: `npci` re-scoped to UPI HELP in-app (FLAG F2); ombudsman / `ombudsman_escalation` / `npci_dispute_draft` gated by the RB-IOS checklist (FLAG F3); 7/3/10-day reminders labelled product recommendations, RB-IOS window labelled as the admissibility window (FLAG F8d); `it_act_sections` / `ncrp_subcategory` unverified and never auto-printed (FLAG F1).
- New decision (Phase 1, ADR-009): Prisma `updated_at` columns keep `@default(now())` only — **no `@updatedAt`** — because the SQL defines no trigger to maintain them; adding it would silently change behaviour. App code or a migration trigger must maintain `updated_at`.
- New decision (Phase 1, ADR-010): the partial index `idx_reminders_remind_at` is declared as a plain `@@index` in Prisma and must be created with its `WHERE status = 'pending'` clause in raw migration SQL (Prisma has no partial-index syntax).
- New decision (Phase 1, ADR-011): document version history is an app-layer obligation (pre-edit content preserved by the API) until the schema owner adds a history table — the SQL's single `content_version` integer is not a history.

**4. Tests executed**

- Static verification only, and stated honestly as such:
  - `grep` counts on `schema.sql`: 12 `CREATE TABLE`, 6 `CREATE TYPE`, 8 `CREATE INDEX`, 13 `REFERENCES`, 5 unique constraints, 36 `DEFAULT`, 24 `NOT NULL`, 19 `TIMESTAMPTZ`, 1 `NUMERIC(12,2)`, 1 `JSONB`, 1 `INET`, 1 `BIGINT`.
  - A parse of the SQL listing every table, enum value, column, FK, unique constraint, default, and nullability — cross-checked against the Prisma file (12 models, 6 enums, 8 `@@index`, 1 `@@unique([case_id, channel])`, 97 columns).
  - Seed rows counted: 5 `fraud_categories` INSERT rows; 0 `bank_directory` seed rows.
  - File checks: `prisma/schema.prisma` exists; `docs/API_CONTRACTS.md` and `docs/DESIGN_TOKENS.md` exist; `DATABASE_DESIGN.md` and `IMPLEMENTATION_PLAN.md` updated.
- **No unit tests run. No integration tests run. No live PostgreSQL, no `prisma migrate`, no `prisma db push`, no `prisma validate` against a live database.** None is claimed. The Prisma schema is generated-from-SQL and unapplied.

**5. Tests passed and failed**

- Static verification checks: all passed (counts match between SQL and Prisma; every expected table present).
- No test suite exists yet to pass or fail. Nothing is claimed as tested live.

**6. Known issues**

- Flags F1–F8 in `DATABASE_DESIGN.md` (unverified seed sections; `npci` re-scope; gated ombudsman; unverified `avg_resolution_days`; app-layer encryption required; no `updated_at` maintenance; partial index not expressible in Prisma; app-enforced gaps: no `amount_lost > 0` CHECK, no reminder de-duplication key, no document version history, no `reminder_type` column, no provenance columns, no `case_number` generator, minimal `audit_log`).
- SQL header claim "All tables have created_at / updated_at" is false (FLAG F6) — recorded, not corrected in the SQL (the SQL is the user's file; correcting it is the schema owner's decision).
- Migration comparison (Prisma-generated migration SQL vs original schema) not done — needs a live PostgreSQL instance.
- `docs/SECURITY_THREAT_MODEL.md`, `docs/TEST_STRATEGY.md`, `docs/DATA_DICTIONARY.md`, `docs/DECISIONS/` ADRs, skill validation, and `/plan` / `/grill` / `/taste` checkpoints were not completed in this phase — they remain Phase 1/2 items.
- No OTP provider, LLM key, storage bucket, or scheduler exists yet — the API contracts name them as TBD.

**7. Security implications**

- No code that handles real user data was written; no credentials, keys, or user data exist in this phase's output.
- The security rules are now contractual: AES-256-GCM app-layer encryption for UTR/beneficiary/`account_last4` (FLAG F5), never log sensitive fields, never expose secrets to the browser, no `NEXT_PUBLIC` secrets, audit logging without sensitive contents, owner-scoped routes with IDOR-safe 403s, signed evidence URLs with 15-minute expiry, upload type/size validation.
- These rules are **documented, not implemented** — implementation is Phase 2+ and must be reviewed before acceptance.
- The pasted-key lesson from prior work applies: no API key is ever pasted in chat or committed to code; keys live only as server-side secrets when a live build starts.

**8. Remaining dependencies**

- A live PostgreSQL instance (to run the migration comparison and apply the schema) — blocks Phase 2 migration work.
- Schema-owner decisions on: the partial index (raw SQL in migration), document version history (history table vs app-layer), `reminder_type` and provenance columns, `updated_at` triggers, `amount_lost > 0` CHECK, reminder de-duplication key (FLAGS F6–F8).
- Verification of `it_act_sections` / `ncrp_subcategory` seed values against an official source, or their removal from the seed (FLAG F1).
- OTP provider, LLM provider, storage provider, scheduler/host selections (API_CONTRACTS.md Appendix B).
- Hindi translations reviewed by a Hindi reader before release.

**9. Next phase readiness**

- **Phase 2 readiness: READY TO START — with a live PostgreSQL instance.** The Prisma schema is generated and the verification checklist is complete except migration comparison and seeding, both of which need the live DB. Phase 2 may proceed with: migration comparison (`prisma migrate diff` vs original SQL), applying the schema, seed scripts (fraud_categories with FLAG F1 handling; bank_directory SBI/HDFC verified only, provenance in the seed manifest), auth implementation, and case APIs.
- Phase 2 may **not** claim the database is deployed or tested until the migration has actually run against a real PostgreSQL instance and the comparison is documented.

**Acceptance:** conventions + tokens + contracts exist; Prisma schema generated from the supplied SQL with flags recorded; threat-model draft and `DATA_DICTIONARY.md` still outstanding (Phase 2); no database work applied to a live DB; no live claims made.

## Phase 2 — Database and Core Backend ✅ COMPLETE (static work only — no live PostgreSQL)

- **Schema received 2026-11-29; Prisma models generated in Phase 1 (unapplied).**
- Migration `prisma/migrations/0001_init/migration.sql` derived verbatim from `schema.sql` (static diff: identical except the 29-line header; partial index `idx_reminders_remind_at` created with its `WHERE status = 'pending'` clause in raw SQL — FLAG F7).
- Seed scripts: `fraud_categories` (5 rows, FLAG F1 handling — `it_act_sections` / `ncrp_subcategory` unverified) and `bank_directory` (SBI + HDFC only, verified, provenance in `docs/SEED_MANIFEST.md`); seed refuses rows without provenance.
- Authentication (phone + OTP, rate limits, expiry, abuse protection) and case APIs implemented as pure TypeScript modules in `backend/` (no live DB calls).
- `docs/SECURITY_THREAT_MODEL.md`, `docs/DATA_DICTIONARY.md` (97 columns), `docs/SEED_MANIFEST.md` written.

### Phase 2 acceptance contract

**1. What was implemented**

- `prisma/migrations/0001_init/migration.sql` — 259 lines: the full `schema.sql` DDL + seed INSERT copied verbatim, plus a 29-line header stating it is **unapplied** and recording the flags. Static diff against `schema.sql`: **identical except the header** (verified with `diff`). 12 tables, 6 enums, 8 indexes (including the partial index with its `WHERE` clause), 13 FKs, 5 unique constraints.
- `prisma/seed.sql` — idempotent seed (`ON CONFLICT DO NOTHING`): 5 `fraud_categories` rows (values verbatim from the SQL, flagged F1) + SBI and HDFC `bank_directory` rows. `avg_resolution_days` left NULL (FLAG F4). No other bank rows.
- `prisma/seed.ts` — TypeScript source of truth: `FRAUD_CATEGORIES` (all `verification_status: 'unverified'`) and `BANK_DIRECTORY` (SBI + HDFC, `verification_status: 'verified'`, `source_url` + `verified_on: '2026-11-29'`, verified-but-not-stored numbers listed separately, HDFC dispute numbers kept separate from its unauthorised number). `validateSeedData()` refuses bank rows without provenance and refuses a non-null `avg_resolution_days`; `buildSeedStatements()` renders 7 idempotent INSERTs. No DB client is imported; nothing has been seeded live.
- `backend/auth.ts` — Indian phone normalisation (+91/91/0/bare → +91, first digit 6–9), crypto-random 6-digit OTP, 10-min expiry, 60-s resend rule, 5/hour per number, 3/15-min per IP, 5 verify attempts, 15-min lockout, one-time use, 64-hex session tokens. OTP value is never logged or returned in a response.
- `backend/encryption.ts` — AES-256-GCM (random 12-byte IV, 16-byte tag, versioned envelope `v: 1`), key from server-side env `CASESAATHI_ENCRYPTION_KEY` only (missing/malformed key is a startup failure, no plaintext fallback), `redact()` for logs. **FLAG F9 (new, measured): envelopes do not fit any encrypted column** — `encryptField()` throws `COLUMN_TOO_SMALL` instead of truncating.
- `backend/cases.ts` — case-number generation (`FR-YYYY-NNNN`), `amount_lost > 0` validation (FLAG F8a), UTR/beneficiary-UPI/account validation, transaction date not in the future, narrative 20–5000 chars, server-validated status transitions, RB-IOS 2026 eligibility checklist (four gates + 30/90-day window computation).
- `backend/reminders.ts` — product follow-ups (bank 7d, UPI 3d, cybercrime 10d) labelled "CaseSaathi suggests…", never as deadlines; RB-IOS window reminders (opens +30d, closes +90d); duplicate prevention (`CONFLICT` within 1 hour); due-query; `sent` only after provider acknowledgement; retry backoff 1h → 6h → 24h, max 3.
- `backend/documents.ts` — deterministic templates (bank letter, NCRP draft, 1930 talking points) from structured fields only; `it_act_sections` never inserted; acknowledgement numbers stay blank until filed; no recovery/hold/refund promises; gated types (`ombudsman_escalation`, `npci_dispute_draft`) run the RB-IOS check and throw `GATED_CHANNEL` when ineligible; narrative rewrite is a stub taking `narrative_raw` only (`generated_by_ai: false` until an LLM provider is connected); edits bump `content_version` and return a history entry (FLAG F8c).
- `docs/SEED_MANIFEST.md` — provenance for all 7 seed rows + verified-but-not-stored numbers + the deliberately-not-seeded list + how to add a bank later.
- `docs/SECURITY_THREAT_MODEL.md` — assets, 6 trust boundaries, threats T1–T10 with controls and residual risk, retention/deletion, open items (F9 highest priority).
- `docs/DATA_DICTIONARY.md` — 97 columns inventoried from the SQL (generated programmatically; count cross-checked against DATABASE_DESIGN.md §5), with sensitivity classification per field (Restricted / Confidential / Internal / Public / Internal-UNVERIFIED) and the 6 enums.
- `docs/DATABASE_DESIGN.md` — FLAG F9 added.
- `tsconfig.json` — strict mode, `allowImportingTsExtensions` (ADR-012: backend modules import with `.ts` specifiers so Node's type-stripping can run them without a build step; no emit).

**2. Files created or changed**

- Created: `prisma/migrations/0001_init/migration.sql` (259 lines); `prisma/seed.sql`; `prisma/seed.ts`; `backend/auth.ts`; `backend/encryption.ts`; `backend/cases.ts`; `backend/reminders.ts`; `backend/documents.ts`; `docs/SEED_MANIFEST.md`; `docs/SECURITY_THREAT_MODEL.md`; `docs/DATA_DICTIONARY.md`; `tsconfig.json`.
- Changed: `docs/DATABASE_DESIGN.md` (FLAG F9 added); `docs/IMPLEMENTATION_PLAN.md` (this section).
- Read only: `schema.sql`, `prisma/schema.prisma`, `docs/API_CONTRACTS.md`, `~/workspace/research_notes/casesaathi-phase0/report.md`.

**3. Architecture decisions**

- ADR-012 (new, Phase 2): backend modules use `.ts` import specifiers with `allowImportingTsExtensions` + `noEmit`, so Node 24 type-stripping can execute and test them without a build step. Revisit if a bundler is adopted.
- ADR-013 (new, Phase 2): the migration is a verbatim copy of `schema.sql` plus a header — it does **not** separate DDL from seed, because the task requires a line-by-line diff of "none" against the supplied SQL. The idempotent `seed.sql` / `seed.ts` are the re-runnable seed path.
- ADR-014 (new, Phase 2): encryption refuses to store rather than truncating (FLAG F9). The unsafe path is a loud error, not silent data loss.
- ADR-002/ADR-003/ADR-004/ADR-006 (Phase 0) carried into code: `npci` = UPI HELP in-app only; ombudsman gated; 7/3/10-day reminders are product suggestions; `it_act_sections` never printed.
- ADR-009/ADR-010/ADR-011 (Phase 1) upheld: no `@updatedAt` invention; partial index in raw migration SQL; document history kept app-side.

**4. Tests executed**

- **Static checks (all passed):** `diff schema.sql` vs migration (identical except 29-line header); grep counts on migration (12 `CREATE TABLE`, 6 `CREATE TYPE`, 8 `CREATE INDEX`, partial index `WHERE status = 'pending'` present); seed statement count (7 INSERTs); data-dictionary generator count (97 columns, cross-checked per table against DATABASE_DESIGN.md §5 — the generator initially reported 91 because enum-typed columns were missed by its regex; the regex was fixed and the recount is 97, confirming the Phase 1 inventory).
- **Smoke test — 57 assertions, 57 passed, 0 failed** (`/tmp/casesaathi-phase2-test.mjs`, run with Node 24 type-stripping, no DB, no test framework): OTP request/verify/rate-limit/lockout/reuse; encryption round-trip + F9 measurements (112-char envelope for a 15-char UPI ID) + missing-key failure; case numbers, amount validation (0 / negative / 3dp rejected), status transitions (incl. closed terminal), RB-IOS eligible/ineligible cases; reminder dates (+7d, +30d, +90d), duplicate `CONFLICT`, retry backoff; document generation (3 standard docs, no `it_act_sections`, no recovery promise, disclaimer present, gated docs rejected when ineligible and generated when eligible, version bump + history); seed validation (5 categories unverified, 2 banks verified, 7 statements, refusal of an unverified bank row).
- **Test-run notes:** two initial failures were test-script bugs, not code bugs (a wrong expected UTR string; an over-broad regex that matched the "does not guarantee recovery" disclaimer). Both were fixed in the test, re-run, and now pass. One genuine finding came out of the run: the smoke test proved F9 applies to **all four** encrypted columns, including `beneficiary_upi_id` VARCHAR(100) — the code and docs were corrected from "may fit short values" to "does not fit".
- **NOT run (no live Postgres, stated honestly):** no `prisma migrate`, no `prisma db push`, no `prisma validate` against a live DB, no seed applied, no OTP sent to a real phone, no LLM call, no storage upload, no scheduler run. None is claimed.

**5. Tests passed and failed**

- Static checks: all passed. Smoke test: 57/57 passed on the final run. No test suite failures remain. Nothing is claimed as tested live.

**6. Known issues**

- **FLAG F9 (highest priority):** encrypted values do not fit the SQL columns. A follow-up migration must widen `utr_reference`, `beneficiary_upi_id`, `beneficiary_account`, `account_last4` (e.g. TEXT) before encrypted values can be stored live. Until then, the encryption module refuses the write.
- Flags F1–F8 unchanged (unverified seed sections; `npci` re-scope; gated ombudsman; unverified `avg_resolution_days`; no `updated_at` maintenance; partial index; app-enforced gaps).
- No live PostgreSQL instance exists in this environment — migration and seed are unapplied by necessity, not by omission.
- No OTP provider, LLM provider, storage bucket, or scheduler is connected (API_CONTRACTS.md Appendix B).
- `docs/TEST_STRATEGY.md` and `docs/DECISIONS/` ADRs are still outstanding (carried from Phase 1).

**7. Security implications**

- No real user data, credentials, or keys exist in this phase's output. The encryption key used in the smoke test was an ephemeral test key (32 zero-ish bytes) set only in the test process environment and deleted afterwards; it was never written to a file.
- The F9 refusal is a security feature: it prevents silent truncation of ciphertext, which would have made decryption fail or, worse, stored a corrupt value.
- Route-layer enforcement (owner-scoping, IDOR 403s, upload validation) is still to be implemented in Phase 3 and tested in Phase 8 — the modules enforce validation and gating, but the HTTP boundary does not exist yet.

**8. Remaining dependencies**

- A live PostgreSQL instance (to apply migration 0001_init, run the seed, and run integration tests) — blocks any live claim about the database.
- Schema-owner decision on FLAG F9 (widen encrypted columns) — blocks live storage of encrypted fields.
- Schema-owner decisions on FLAGS F6–F8 (updated_at triggers, document history table, `reminder_type` / provenance columns, `amount_lost > 0` CHECK, reminder de-duplication key).
- Verification of `it_act_sections` / `ncrp_subcategory` seed values against an official source, or their removal (FLAG F1).
- OTP provider, LLM provider, storage provider, scheduler/host selections.

**9. Next phase readiness**

- **Phase 3 readiness: READY TO START for UI work.** The backend modules define the exact validation, gating, and labelling rules the screens must follow; the API contracts define the routes. Phase 3 may proceed with: onboarding, home, triage, Golden Hour, guided intake — using these modules as the source of truth for validation and copy.
- Phase 3 may **not** claim auth, case creation, or document generation work against a live database until a live PostgreSQL instance exists and the migration + seed have actually run.

**Acceptance:** migration derived verbatim from the supplied SQL with a clean static diff; seeds defined with provenance and F1 handling; auth + encryption + case + reminder + document logic implemented as tested pure modules (57/57 smoke assertions); threat model, data dictionary (97 columns), and seed manifest written; nothing claimed live. **Blockers carried forward: no live Postgres; FLAG F9 column widening.**

## Phase 3 — User Experience ✅ COMPLETE (demo, not live — Modules 01–05)

Built as a hosted web app artifact, slug `casesaathi` — demo OTP 123456, no real SMS, no live Postgres, no live submission, no recovery promised. Ships empty (verified: cases [], profile null after probe reset).

- Module 01 Onboarding: phone input + demo OTP, clearly labelled demo.
- Module 02 Home: large "I've been scammed" CTA, 1930 call button, My Cases, locked RBI Ombudsman card.
- Module 03 Triage: all 5 categories exactly from schema.sql. No IT Act/BNS section numbers anywhere.
- Module 04 Golden Hour: call 1930, bank-first with SBI unauthorised 1800 11 1109 and HDFC numbers, safe fallback for other banks, evidence-preservation checklist, cybercrime.gov.in link.
- Module 05 Intake wizard: 8 steps (amount, date/time, UTR, beneficiary, bank + last-4, evidence metadata, narrative, review), draft save/resume, English/Hindi toggle, 7/3/10-day follow-ups labelled as CaseSaathi suggestions, not deadlines.

### Phase 3 acceptance contract

**1. What was implemented:** the 5 modules above as a fullstack web artifact. Builder audit passed: no console errors, no mobile overflow; probe drove phone → OTP → home → triage → Golden Hour end to end.

**2. Files:** the app lives in the hosted artifact `casesaathi` (source under `workspace/ts-spaces/casesaathi/`, 137 MB including node_modules/dist/app.db — NOT pushed to git, see below). This repo records Phase 3 in this plan only; no Phase 3 source files were added to this repo in this push.

**3. Tests executed:** builder audit + probe (happy path). Independent server-action check by the coordinator: valid draft saved (id 1, ₹12,500, QR scam); probe data then reset, app ships empty.

**4. Tests passed and failed — DEFECT FOUND:** server-side validation is NOT enforced in the artifact's `savedraft` action. A draft with amount "0" was accepted (id 2), and a draft with invalid UTR (`bad utr!!`), invalid beneficiary UPI (`not-a-upi-id`), last-4 `12`, and a 9-character narrative was also accepted (id 3). Backend `cases.ts` requires amount > 0, UTR 1–50 alphanumeric, UPI `name@bank` shape, last-4 exactly 4 digits, narrative 20–5000 chars. The client wizard may validate, but per API_CONTRACTS.md the server is the enforcement point. **Fix required before Phase 4: enforce `backend/cases.ts` validation in `savedraft`, then re-probe the invalid cases.**

**5. Known issues:** the validation defect above; demo label / absence of unverified numbers in UI copy rests on the builder's probe, not an independent visual check by the coordinator; FLAG F9 still open (encrypted columns too small).

**6. Security implications:** demo OTP 123456 is public by design for the demo; no real user data, no live DB, no secrets in the app. Demo data lives in the artifact's demo storage only.

**7. Remaining dependencies:** live Postgres, SMS/OTP provider, signed-URL evidence storage, LLM narrative rewriting, scheduler/Web Push — all still needed for live.

**8. Next phase readiness:** Phase 4 may start only after the `savedraft` validation fix is verified. Modules 06–09 (documents, filing, dashboard, reminders, rights) are later phases.

**Acceptance:** Modules 01–05 delivered as a demo, with one known defect (server validation) recorded above, not concealed. **Not production-ready.**

## Phase 4 — Evidence and Offline Capability ✅ COMPLETE (demo, not live)

Built on the Phase 3 app (artifact slug `casesaathi`) after the Phase 3
validation fix was verified. Evidence upload and offline behaviour added
to the intake wizard (step 6) and the case view in My Cases.

- Evidence: pick a real file + evidence type (transaction/chat/SMS
  screenshot, call recording, bank statement, other). **Metadata only**
  (name, type, size, upload time) is kept, listed per case with a remove
  action, labelled exactly "Metadata saved on this phone — file upload
  needs a storage provider". Type/size rules enforced server-side as
  well as in the picker: images JPEG/PNG/WebP ≤ 10 MB, audio MP3/M4A/OGG
  ≤ 25 MB, PDF ≤ 10 MB; anything else rejected with a friendly message
  naming the allowed types and limits.
- Offline: drafts and evidence metadata persist locally in the app and
  survive reload; an online/offline banner ("You're offline. Drafts
  save on this phone and sync later.") with Simulate offline / back
  online controls for testing; every draft and evidence item shows a
  sync status ("Saved on this phone" / "Syncing…" / "Synced" /
  "Sync failed — will retry") plus a "Try syncing now" retry; sync is
  idempotent — each draft/evidence item carries a stable client key
  the server upserts by, so retries never duplicate.
- Design record: `docs/OFFLINE_SYNC_DESIGN.md` — IndexedDB store
  shapes, connectivity detection, outbox sync with backoff retry,
  last-write-wins conflict rule with user notice + `conflict_backup`,
  service-worker allow/deny lists (no authenticated case API responses
  in a public cache), safe draft cleanup, and the plain statement that
  browser storage is not described as fully secure.

### Phase 4 acceptance contract

**1. What was implemented:** the evidence + offline features above in
the artifact; `docs/OFFLINE_SYNC_DESIGN.md` in the repo. The Phase 3
`saveDraft` validation fix was re-probed as part of this phase and is
still enforced (see §4).

**2. Files:** created `docs/OFFLINE_SYNC_DESIGN.md`; changed this plan
(this section). The app changes live in the hosted artifact
`casesaathi` (source under `workspace/ts-spaces/casesaathi/`, not
pushed to git — same as Phase 3). No repo code files were added in
this phase; migration 0002 stays queued/unapplied, `schema.sql`
untouched (FLAG F9).

**3. Tests executed (independent re-probe by the coordinator, via the
artifact's server actions — not the builder's word alone):**
- Validation regression: amount `"0"` → rejected ("Amount lost must
  be more than zero"); UTR `"bad utr!!"` → rejected ("UTR must be
  1–50 letters or digits"); valid draft (₹12,500, 12-digit UTR,
  `scammer@okhdfc`, last-4 `1234`, narrative ≥ 20 chars) → saved
  (id 5); partial draft (amount only) → saved (id 6).
- Evidence: `.exe` / `application/x-msdownload` → rejected with the
  allowed-types message; 11 MB PNG → rejected (10 MB limit); valid
  PNG metadata → saved (evidence id 1, listed on the case).
- Idempotency: repeat `saveDraft` with the same clientKey → same
  case id 5; repeat `addEvidence` with the same clientKey → same
  evidence id 1. No duplicates created.
- Builder probe (sandbox): offline draft saved from the wizard showed
  "Saved on this phone" on the home resume card and in the wizard,
  survived a page reload via localStorage; case view shows the
  Evidence section with the exact storage-provider label and a
  Synced badge.
- Cleanup: probe cases 5 and 6 deleted afterwards; final `getState`
  shows only the user's own pre-existing case (id 4) and profile —
  user data untouched.

**4. Tests passed and failed:** all server-action probes above
passed (4 validation cases, 3 evidence cases, 2 idempotency cases).
No failures. One limit, honestly stated: a live offline→online UI
cycle could not be exercised in the probe sandbox because the sandbox
browser itself reports offline (navigator.onLine false under egress
lockdown); the reconnect path (auto-flush + "Try syncing now" →
idempotent server upsert) was verified at the action level, and the
offline-save path was verified by screenshot in the sandbox. The
offline banner / simulate toggle rendering rests on the builder's
probe, not an independent visual check by the coordinator.

**5. Known issues:** the sandbox offline-cycle limit above; real
IndexedDB in a production build, real service-worker cache behaviour,
real signed-URL upload, and real multi-device conflict handling are
not tested (no live backend) — recorded in OFFLINE_SYNC_DESIGN §9.
No unverified numbers or statutory sections appeared in any new copy
(checked: evidence/offline copy only).

**6. Security implications:** evidence file names can themselves be
sensitive; they are shown to the owning user only, never logged, and
never sent anywhere except the owning case's sync. No file bytes are
stored in the demo. No authenticated responses are cached (§5 of the
design doc). No secrets/OTPs/tokens stored locally. FLAG F9 still
open (encrypted columns too small; migration 0002 queued).

**7. Remaining dependencies:** live Postgres (migration 0001 + 0002),
storage provider for signed-URL uploads, SMS/OTP provider, LLM
provider, scheduler/Web Push — all still needed for live.

**8. Next phase readiness:** Phase 5 (Document Intelligence) is
ready to start. It needs an LLM provider decision for live narrative
rewriting; until then the narrative stub (`generated_by_ai: false`)
from Phase 2 stands, and documents must stay deterministic.

**Acceptance:** evidence metadata + offline behaviour delivered as a
demo, validation fix re-verified, idempotency proven at the action
level, probe data cleaned up, user data untouched. **Not
production-ready.**

## Phase 5 — Document Intelligence

- Deterministic templates (bank letter, cybercrime draft, 1930 talking points).
- Narrative-only LLM service (LLM receives narrative_raw only).
- Validation, document editor, version history (`content_version` increments on every saved edit).

**Acceptance:** structured fields populate deterministically; LLM output contains no invented dates/names/amounts/legal assertions; incomplete mandatory documents cannot be marked ready.

## Phase 6 — Filing and Case Management

- Complaint channels (configurable records), acknowledgement tracking, case dashboard, timeline.
- RB-IOS gated checklist (four gates, computed dates).

**Acceptance:** channels link to official destinations; statuses update from user-recorded acknowledgements; RB-IOS stays locked until eligible; no auto-submission anywhere.

## Phase 7 — Reminders and Educational Features

- Scheduled reminders (7/3/10-day product follow-ups labelled as such; RB-IOS 30/90-day window labelled as the admissibility window), notification delivery with retry and duplicate prevention, user preferences respected.
- Know Your Rights, Scam Advisories (content driven by the source register).

**Acceptance:** reminders fire once (no duplicates); no reminder is presented as a government deadline except the labelled RB-IOS window.

## Phase 8 — Independent Quality Review

- Security audit; domain accuracy review (re-check S1–S15); UX review; backend review; E2E testing (10-step journey); performance testing (Lighthouse, PWA checks); accessibility testing (automated checks + manual pass).

**Acceptance:** findings addressed or documented; no critical security finding open; E2E journey passes end to end.

## Phase 9 — Deployment

- Production configuration; database provisioning; environment setup; PWA validation; Vercel deployment (production target) / artifact delivery (this environment, labelled as demo unless the live path is built); final deployment verification; README and handover.

**Acceptance:** deployment actually tested; README and setup instructions complete; nothing described as production-ready that is not.

---

## Phase acceptance contract (applies to every phase)

At the conclusion of every phase, produce:

1. What was implemented.
2. Files created or changed.
3. Architecture decisions.
4. Tests executed.
5. Tests passed and failed.
6. Known issues.
7. Security implications.
8. Remaining dependencies.
9. Next phase readiness.

Do not silently skip failed tests. Do not conceal blockers. Do not fabricate successful deployment, test results, or integrations. If the user must provide a schema, credential, or external service authorisation, identify that dependency explicitly. The principal agent must review the output before accepting the phase.
