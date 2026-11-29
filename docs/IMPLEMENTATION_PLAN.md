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

## Phase 5 — Document Intelligence ✅ COMPLETE (demo, not live)

Built on the Phase 4 app (artifact slug `casesaathi`). Each case in My Cases
now has a Documents screen: the 3 deterministic documents generated
server-side from the case's validated fields only — bank complaint letter,
cybercrime complaint draft (cybercrime.gov.in), 1930 helpline talking
points. Missing fields stay visible `[TO BE FILLED]` placeholders; no
statutory section numbers anywhere; no recovery promises; no invented
reference numbers. The narrative is the user's own words, labelled
"narrative as written — no AI rewrite yet" (`generated_by_ai: false`) —
no LLM is connected and no API key exists, so the deterministic stub ships.
Documents are editable with version history (every saved edit increments
`content_version` and keeps the previous version with its edit time; empty
content is rejected). Mark-ready is blocked — in the UI and on the server —
until mandatory fields are filled. The RBI Ombudsman and NPCI/UPI HELP
documents stay locked behind the four RB-IOS gates, listed on their cards.
LLM provider decision (user chose option C, 2026-11-29): Gemini Flash-Lite
free tier via Google AI Studio, DEMO ONLY — free-tier content may be used
by Google to improve products and may be read by reviewers, so no real
victim narrative is ever sent to it; the LLM receives only `narrative_raw`.
Design record: `docs/DOCUMENT_GENERATION.md`.

### Phase 5 acceptance contract

**1. What was implemented:** the Documents screen + document server
actions in the artifact; `docs/DOCUMENT_GENERATION.md` in the repo
(deterministic templates, narrative-only LLM service design, editor +
version history, mark-ready gate, RB-IOS gating, security/privacy,
honest limits). No repo code files were added in this phase;
`backend/documents.ts` (Phase 2) remains the reference implementation.

**2. Files:** created `docs/DOCUMENT_GENERATION.md`; changed this plan
(this section). The app changes live in the hosted artifact `casesaathi`
(source under `workspace/ts-spaces/casesaathi/`, not pushed to git — same
as Phases 3–4). Migration 0002 stays queued/unapplied, `schema.sql`
untouched (FLAG F9).

**3. Tests executed (builder verification, probed through the artifact's
server actions on the sandbox DB — not the builder's word alone):**
- Generation: 3 documents generated for a valid probe case (HDFC Bank,
  INR 7500, 20 November 2026, category display name, last-4 9876, case
  FR-2026-0007, profile name/phone) — all fields populated deterministically
  and exactly; narrative verbatim as written, `generatedByAi` false;
  reference numbers left as `[TO BE FILLED]` placeholders; no IT Act /
  BNS / BNSS sections; explicit "does not guarantee recovery" wording.
- Edit: empty edit rejected ("Document content cannot be empty"); a real
  edit incremented `content_version` 1→2 and a reference fill 2→3, with
  both previous versions kept in `document_history` (version number +
  edited timestamp + full prior content); the reference value replaced the
  placeholder in the text.
- Mark-ready: rejected on the bank letter while the bank reference was
  missing (error named the missing fields); succeeded after the reference
  was filled; talking points marked ready immediately (no mandatory
  references, per spec).
- Gated: `generateGatedDocument` for `ombudsman_escalation` rejected with
  all four unmet RB-IOS gates listed.
- Validation regression: amount `"0"` rejected ("Amount lost must be more
  than zero"); UTR `"bad utr!!"` rejected; valid completed case saved;
  amount-only partial draft saved.
- Cleanup: probe cases/documents/history deleted afterwards; final
  `getState` shows only the user's pre-existing case (id 4) and profile —
  user data untouched.

**4. Tests passed and failed:** all server-action probes above passed.
No failures. One limit, honestly stated: the demo LLM rewrite path was
not exercised (no Gemini key exists, by design); the stub is what ships,
and the demo-only rewrite on labelled sample narratives is untested until
a key is configured server-side. The Documents screen rendering rests on
the builder's probe, not an independent visual check by the coordinator.

**5. Known issues:** no Gemini API key configured (by design — demo
only); `pdf_url` stays empty until a storage provider exists; real
multi-device version-history conflicts untested (no live backend). No
unverified numbers or statutory sections appeared in any new copy.

**6. Security implications:** the LLM boundary is enforced by
construction (narrative-only input); no key, OTP, token, or secret in
the repo, the app's demo storage, or any document. Sensitive fields
(UTR, beneficiary identifiers, account last-4) are never sent to the LLM
and never logged. FLAG F9 still open (encrypted columns too small;
migration 0002 queued).

**7. Remaining dependencies:** live Postgres (migrations 0001 + 0002),
Gemini API key as a server-side secret (demo-only free tier; a paid tier
with no-training terms is a separate Phase 9 decision for live use),
storage provider for signed-URL PDF export, SMS/OTP provider,
scheduler/Web Push — all still needed for live.

**8. Next phase readiness:** Phase 6 (Filing and Case Management) is
ready to start — complaint channels, acknowledgement tracking, case
dashboard, timeline, RB-IOS gated checklist. No LLM decision blocks it.

**Acceptance:** deterministic documents generated, edited with version
history, mark-ready gated, RB-IOS gating enforced, validation regression
passing, probe data cleaned up, user data untouched. **Not
production-ready.**

## Phase 6 — Filing and Case Management ✅ COMPLETE (demo, not live)

Built on the Phase 5 app (artifact slug `casesaathi`). Each case now has five complaint channel cards — bank, 1930 helpline, cybercrime portal, UPI HELP, RBI Ombudsman — with verified destinations only (SBI grievance portal crcf.sbi.co.in, cybercrime.gov.in, cms.rbi.org.in when eligible, 1930 / SBI 1800 11 1109 / HDFC 1800 258 6161, safe fallback for other banks), a Copy document action for the matching generated document, and plain wording that UPI HELP is for pending/failed/merchant issues only in the UPI app — never a fraud filing channel. Users record their own filings (reference number required for bank/portal/Ombudsman, optional for 1930 and UPI HELP) with server-validated status transitions (not_started → filed → acknowledged → resolved; rejected from filed/acknowledged) and a case timeline of every filing and status change, newest first. Follow-ups are always labelled "CaseSaathi suggests checking…" (bank 7 days, UPI 3 days, cybercrime 10 days), never a deadline. My Cases is now a dashboard — case number, ₹ amount with Indian grouping, status chip with text label, N-of-5 channel progress, next suggested action — opening a case detail with summary, channels, documents with versions, evidence, and timeline in one place. The Ombudsman card carries the four-gate RB-IOS checklist with computed window-open (bank complaint date + 30 days) and window-close (+90 days) dates; Ombudsman filings are refused server-side until all gates pass, and a 1930/portal filing never counts toward the bank-first gate. No automated submission anywhere — the user files on the official channels themselves.

### Phase 6 acceptance contract

**1. What was implemented:** the Channels + Dashboard + Timeline screens and their server actions in the artifact (`recordfiling`, `updatefilingstatus`, `saveombudsmaninputs`, `getstate` with filings/timeline/eligibility). No repo code files were added in this phase; `backend/cases.ts` (`checkRbIosEligibility`), `backend/documents.ts` (gated docs) and `backend/reminders.ts` (follow-up copy/dates) from Phase 2 remain the reference implementations.

**2. Files:** changed this plan (this section). The app changes live in the hosted artifact `casesaathi` (source under `workspace/ts-spaces/casesaathi/`, not pushed to git — same as Phases 3–5). Migration 0002 stays queued/unapplied, `schema.sql` untouched (FLAG F9).

**3. Tests executed (coordinator verification, probed through the artifact's server actions on the sandbox DB — not the builder's word alone; builder's own probes agree):**
- Baseline: `getState` showed only the user's pre-existing case (id 4, FR-2026-0004) and profile — filings, timeline, documents, evidence all empty.
- Validation regression: amount `"0"` rejected ("Amount lost must be more than zero"); UTR `"bad utr!!"` rejected ("UTR must be 1–50 letters or digits"); valid completed probe case saved (id 7, HDFC, ₹7,500, QR scam, 12-digit UTR, last-4 9876, 20+ char narrative).
- Documents: 3 standard documents generated for the probe case — bank letter, cybercrime draft, 1930 talking points — deterministic from validated fields only, `generated_by_ai: false`, reference numbers as `[TO BE FILLED]` placeholders, no invented fields, no IT Act/BNS/BNSS sections, explicit "does not guarantee recovery" wording.
- Filing recording: bank filing without a reference refused; with reference HDFC-CMP-98765 (filed 2026-10-01) saved; 1930 filing with no reference accepted; every filing/status change wrote a timeline event (7 events, newest first, including `case_created`, `case_completed`, `documents_generated`, `filing_recorded`, `filing_status_changed`).
- Status transitions: filed → resolved refused with the allowed steps listed ("acknowledged, rejected"); filed → acknowledged succeeded.
- RB-IOS gating: Ombudsman filing on the fresh case refused with the three unmet gates listed; after the bank filing aged past 30 days, eligibility computed eligible=true with all four gates passing and window 2026-10-31 → 2027-01-29, and the Ombudsman filing (reference CMS-RBI-555) then succeeded. The unsatisfactory-reply route via `saveombudsmaninputs` was verified by the builder to flip eligibility the same way. A 1930/portal filing never counts toward the bank-first gate.
- Cleanup: probe case 7 deleted afterwards; final `getState` shows only the user's case (id 4) and profile — filings, timeline, documents, evidence all empty again, user data untouched.

**4. Tests passed and failed:** all server-action probes above passed. No failures. One limit, honestly stated: the actual clipboard write of Copy document could not be exercised inside the sandboxed probe browser (the button renders and calls `navigator.clipboard` with a select-and-copy fallback; the document text it copies is the server-generated content verified above). The Channels/Dashboard/Timeline screen rendering rests on the builder's audit probe, not an independent visual check by the coordinator.

**5. Known issues:** the gated ombudsman/NPCI documents stay locked even when the Ombudsman channel unlocks — Phase 6 gates the channel and its filing, per the brief; generating the gated documents still runs the same RB-IOS check (Phase 5 behaviour, unchanged). Real multi-device conflict handling and real service-worker cache behaviour remain untested (no live backend). No unverified numbers or statutory sections appeared in any new copy.

**6. Security implications:** no auto-submission, no scraping, no unofficial gov APIs — the app only records what the user reports. No key, OTP, token, or secret in the repo, the app's demo storage, or any filing. Sensitive fields (UTR, beneficiary identifiers, account last-4) are never sent to any LLM and never logged. FLAG F9 still open (encrypted columns too small; migration 0002 queued).

**7. Remaining dependencies:** live Postgres (migrations 0001 + 0002), Gemini API key as a server-side secret (demo-only free tier; a paid tier with no-training terms is a separate Phase 9 decision for live use), storage provider for signed-URL PDF export, SMS/OTP provider, scheduler/Web Push — all still needed for live.

**8. Next phase readiness:** Phase 7 (Reminders and Educational Features) is ready to start — scheduled reminders (7/3/10-day product follow-ups, RB-IOS 30/90-day window), notification delivery with retry and duplicate prevention, Know Your Rights and Scam Advisories. The follow-up suggestions recorded in Phase 6 are display-only; the scheduler itself is Phase 7 work.

**Acceptance:** channels link to official destinations; statuses update from user-recorded acknowledgements; RB-IOS stays locked until eligible; no auto-submission anywhere; validation and document regressions passing; probe data cleaned up; user data untouched. **Not production-ready.**

## Phase 7 — Reminders and Educational Features ✅ COMPLETE (demo, not live)

Built on the Phase 6 app (artifact slug `casesaathi`). Recording a filing now auto-creates its product follow-up reminder — bank +7 days, UPI HELP +3 days, cybercrime portal +10 days, 1930 helpline +10 days — always worded "CaseSaathi suggests checking…", never a deadline. A bank filing also creates the two RBI Ombudsman admissibility window reminders (window opens at bank complaint date + 30 days, or the longer recorded timeline; closes 90 days after the timeline expires or the last communication, whichever is later), labelled as the admissibility window, never a promise of recovery. New Reminders screen with a "Due now" view, per-case reminder lists, status chips (pending / sent / dismissed / cancelled) and Dismiss / Cancel; server-side duplicate prevention refuses a same case + channel reminder within 1 hour as a CONFLICT, and the same client key returns the existing reminder. Nothing is marked "sent" — there is no scheduler or Web Push provider in this demo, and the app says so plainly, showing the 1h → 6h → 24h (max 3 retries) delivery policy as text. Know Your Rights is rebuilt only from the Regulatory Source Register (bank-first with proof, 1930 / 112 / cybercrime.gov.in, RB-IOS gating in plain words including free filing routes, 14448 guidance-only, ₹30 lakh + ₹3 lakh compensation, the RBI 2017 liability position in general terms with the explicit caveat never to assume zero liability, evidence preservation, UPI safety, verified SBI/HDFC numbers plus the safe fallback), and Scam Advisories has one card per fraud category with only the two verified statistics (McAfee 2023, 47% of Indian adults exposed; Home Ministry / Rajya Sabha, seniors ₹4,005 cr in 2025) with sources shown. Every education screen is labelled general educational information, not legal advice. No IT Act / BNS / BNSS section numbers anywhere; no recovery promised.

### Phase 7 acceptance contract

**1. What was implemented:** the Reminders + Know Your Rights / Scam Advisories screens and their server actions in the artifact (`createreminder`, `createwindowreminders`, `setreminderstatus`, `getstate` now returns all reminders). One alignment fix: `channels.ts` helpline_1930 followUpDays changed null → 10 so the Phase 6 channel card and the Phase 7 engine agree with `backend/reminders.ts` (1930 +10 days). `backend/reminders.ts` (Phase 2) remains the reference implementation for dates, copy, dedupe, and backoff.

**2. Files:** changed this plan (this section). The app changes live in the hosted artifact `casesaathi` (source under `workspace/ts-spaces/casesaathi/`, not pushed to git — same as Phases 3–6). Migration 0002 stays queued/unapplied, `schema.sql` untouched (FLAG F9).

**3. Tests executed (coordinator verification, probed through the artifact's server actions on the sandbox DB — not the builder's word alone; builder's own probes agree):**
- Baseline: `getState` showed only the user's pre-existing case (id 4, FR-2026-0004) and profile — reminders, filings, documents, evidence, timeline all empty.
- Validation regression: amount `"0"` rejected ("Amount lost must be more than zero"); UTR `"bad utr!!"` rejected ("UTR must be 1–50 letters or digits"); valid completed probe case saved (id 8, HDFC, ₹12,500, QR scam, 12-digit UTR, last-4 1234, 20+ char narrative).
- Documents regression: 3 standard documents generated for the probe case — bank letter, cybercrime draft, 1930 talking points — deterministic from validated fields only, `generated_by_ai: false`, narrative as written, references as `[TO BE FILLED]`, "does not guarantee recovery" wording, no invented fields, no section numbers.
- Filing + auto-reminders: bank filing with reference HDFC-CMP-11111 filed 2026-11-20 saved; auto-created bank follow-up due 2026-11-27 (+7), RB-IOS window open 2026-12-20 (+30) and close 2027-03-20 (+90) — matching the Phase 6 eligibility window exactly; timeline gained `reminder_created` events.
- Reminder creation: UPI HELP reminder due 2026-11-23 (+3), cybercrime portal 2026-11-30 (+10), 1930 helpline 2026-11-30 (+10); all messages use the "CaseSaathi suggests…" wording; window messages state "not a promise of recovery".
- Duplicate prevention: `createreminder` for the same case + channel + filed date refused with CONFLICT ("A reminder for this case and channel is already scheduled around that time. No duplicate was created."); same clientKey returned the same reminder id 4 twice (idempotent); `createwindowreminders` re-run returned the existing ids [2, 3] — no duplicates.
- Dismiss: reminder 4 dismissed, a second dismiss refused ("already dismissed"), and it stayed dismissed in the final `getState`.
- Cleanup: probe case 8 deleted afterwards; final `getState` shows only the user's case (id 4) and profile — reminders, filings, documents, evidence, timeline all empty again, user data untouched.

**4. Tests passed and failed:** all server-action probes above passed. No failures. Limits, honestly stated: the Reminders / Know Your Rights / Scam Advisories screen rendering and the "Due now" view rest on the builder's audit probe, not an independent visual check by the coordinator (education copy is client-side content; the coordinator verified it only through the builder's copy audit — grep found no IT Act/BNS section numbers anywhere, and the word "deadline" appears only in pre-existing Phase 3/6 negations and in code comments/action descriptions, never in new user-facing follow-up copy — and through the server-side reminder messages and document text quoted above). Live push delivery, real scheduler behaviour, and real multi-device reminder state remain untested (no live backend).

**5. Known issues:** no reminder can ever be marked "sent" in this demo — there is no scheduler or Web Push provider; the app states this plainly. The gated ombudsman/NPCI documents still run the Phase 5 RB-IOS check (unchanged). No unverified numbers, statutory sections, or deadline wording appeared in any new user-facing copy.

**6. Security implications:** no key, OTP, token, or secret in the repo, the app's demo storage, or any reminder. Sensitive fields (UTR, beneficiary identifiers, account last-4) are never sent to any LLM and never logged; Gemini Flash-Lite remains demo-only with no key configured. FLAG F9 still open (encrypted columns too small; migration 0002 queued).

**7. Remaining dependencies:** live Postgres (migrations 0001 + 0002), scheduler/Web Push provider for live reminder delivery, Gemini API key as a server-side secret (demo-only free tier; a paid tier with no-training terms is a separate Phase 9 decision for live use), storage provider for signed-URL PDF export, SMS/OTP provider — all still needed for live.

**8. Next phase readiness:** Phase 8 (Independent Quality Review) is ready to start — security audit, domain accuracy re-check (S1–S15), UX review, backend review, E2E testing (10-step journey), performance, accessibility. Phase 7 adds no new live dependency beyond those already listed.

**Acceptance:** reminders fire once (no duplicates — verified by CONFLICT refusal and idempotent client keys); no reminder is presented as a government deadline except the labelled RB-IOS window; education content is verified-source only and labelled not legal advice; validation and document regressions passing; probe data cleaned up; user data untouched. **Not production-ready.**

## Phase 8 — Independent Quality Review ✅ COMPLETE (review only — no new features)

- Security audit; domain accuracy review (re-check S1–S15); UX review; backend review; E2E testing (10-step journey); performance testing (Lighthouse, PWA checks); accessibility testing (automated checks + manual pass).

### Phase 8 acceptance contract

**1. What was implemented:** nothing was built — this phase is a review. Full
findings are in `docs/QUALITY_REVIEW.md`. Security audit of the demo app
(artifact slug `casesaathi`) and `backend/*.ts`; domain accuracy re-check of
every user-facing number, helpline, link and regulatory claim against
`REGULATORY_SOURCE_REGISTER.md` S1–S15; UX + accessibility review; backend
module review; 10-step E2E journey probed through the artifact's server
actions; performance/accessibility notes.

**2. Files created or changed:** `docs/QUALITY_REVIEW.md` (new, 24.5 KB);
`docs/IMPLEMENTATION_PLAN.md` (this section). No artifact files were edited;
no fix edit was made in this phase — no finding met the "critical and safely
fixable" bar. No commit / push in this phase.

**3. Architecture decisions:** none — review only. Existing decisions stand;
FLAG F9 (migration 0002 queued/unapplied) unchanged; `schema.sql` untouched;
Gemini Flash-Lite remains demo-only with no key.

**4. Tests executed:** (a) security audit — server-side validation re-probe
(amount 0, bad UTR, bad beneficiary, 9-char narrative), logging grep (zero
`console.*` in server/client), upload probes (.exe, 11 MB PNG, valid PNG),
auth probes (wrong/correct demo OTP), secrets grep, LLM-boundary review,
full-account-number checks, status-transition probes; (b) domain re-check —
grep over all client/server source for section numbers, ack prefixes,
unverified stats, non-SBI/HDFC numbers, and copy review of every channel,
document and rights/advisories screen; (c) E2E 10-step journey through
server actions: onboarding → home → triage → Golden Hour → intake (valid
+ partial draft) → evidence → documents (generate + edit + mark-ready
gating) → channels (file bank with reference, acknowledge) → reminders
(auto-created, duplicate refused) → rights/advisories; (d) UX/a11y source
review — touch targets, focus styles, labels/aria, Hindi coverage;
(e) performance notes — bundle sizes measured, offline behaviour as in
Phase 4.

**5. Tests passed and failed:** E2E 10/10 steps pass. Validation re-probe:
all 4 invalid inputs rejected; valid + partial drafts saved. Uploads: .exe
and 11 MB PNG rejected; valid PNG saved. Status transitions: filed →
acknowledged succeeded, filed → resolved refused with allowed steps.
Ombudsman filing refused with unmet gates; 1930-only case still shows
bank-first FAIL (1930 never satisfies the gate). Reminders: bank +7d
2026-11-27, window 2026-12-20 → 2027-03-20, duplicate CONFLICT, dismiss +
second-dismiss refused. **Failed / not run:** no Lighthouse scores, no PWA
install test, no real service-worker run, no automated a11y scan, no
screen-reader pass, no multi-user IDOR test (demo is single-user) — none
claimed. Failures recorded as findings, not concealed: see item 6.

**6. Known issues (full detail in `docs/QUALITY_REVIEW.md`):** **Critical —
none.** **Medium — M1** no owner-scoping/IDOR enforcement in the demo
artifact (live route layer must enforce it; threat model T1 residual
medium); **M2** sensitive fields stored in plaintext in the demo DB (F5/F9;
no encryption claimed live); **M3** zero visible focus indicators in the
UI (WCAG 2.4.7); **M4** secondary pill buttons (status "Mark as …",
Dismiss/Cancel, language toggle) ≈22–26 px, below the 44 px token.
**Low — L1** "portal report is not itself an FIR" stated as flat fact
(spec says phrase cautiously); **L2** re-sign-in creates a duplicate
profile row (id 1 → 2); **L3** document amounts unformatted ("INR 12500");
**L4** generated documents English-only; **L5** `docs/TEST_STRATEGY.md`
and `docs/DECISIONS/` still outstanding; **L6** demo OTP public by design
with no rate limiting in the artifact. Domain mismatches found: 1 (L1);
all other numbers, links and claims match S1–S15. Probe cases 9 and 10
were deleted after the E2E run; final `getState` shows only the user's
case 4 and profile.

**7. Security implications:** no critical security finding is open. The two
medium security findings are live-readiness blockers, not demo defects:
M1 (owner-scoping must be implemented in the route layer and tested with a
second-user IDOR suite before live use) and M2 (F9 blocks app-layer
encryption; no real victim data in the demo). No secrets, keys or OTPs in
code; no sensitive values in logs; no LLM receives anything but
narrative_raw; no real victim narrative sent to any LLM.

**8. Remaining dependencies:** live Postgres (migrations 0001 + 0002),
scheduler/Web Push provider, Gemini API key as a server-side secret
(demo-only free tier; a paid tier with no-training terms is a separate
Phase 9 decision), storage provider for signed-URL uploads/PDF export,
SMS/OTP provider — all still needed for live. Lighthouse / PWA install /
real service worker / automated a11y scan / screen-reader pass still
unrun (Phase 9).

**9. Next phase readiness:** Phase 9 (Deployment) is a separate decision and
is NOT started by this review. Before deployment, the Phase 9 owner must
close or explicitly accept M1–M4, apply migration 0002 with its paired
`COLUMN_WIDTHS` change, run the live test suite (including IDOR, log-audit
and upload tests), run Lighthouse and the a11y scan, and re-verify S1–S15
URLs (register maintenance rule 1).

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
