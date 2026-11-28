# CaseSaathi — Implementation Plan

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 0 complete (this document). Phases 1–9 planned, not started.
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

## Phase 1 — Architecture and Engineering Foundation

- Establish project conventions.
- Create custom skills (done in Phase 0 pack — validate with the skill validation command).
- Create specialist agents (done in Phase 0 pack).
- Define API contracts (marked pending schema confirmation where applicable).
- Establish UI design tokens.
- Set up the Next.js application (production target) / artifact scaffolding (this environment) — with the demo-vs-live gap documented.
- Set up environment validation.
- Configure linting and testing.
- Draft `docs/SECURITY_THREAT_MODEL.md`, `docs/API_CONTRACTS.md`, `docs/DECISIONS/`.

**Acceptance:** conventions + tokens + contracts exist; threat-model draft exists; no database work started; no live claims made.

## Phase 2 — Database and Core Backend ⛔ BLOCKED

- **Requires `schema.sql`. Do not start until it arrives.**
- Use the supplied schema; create Prisma models; implement migrations / schema sync; compare generated migration SQL with the original.
- Add seed scripts (fraud_categories, bank_directory — SBI/HDFC verified only, provenance recorded; seed script refuses numbers without `source_url` + `verified_on`).
- Implement authentication (phone + OTP, rate limits, expiry, abuse protection).
- Implement case APIs.

**Acceptance:** Prisma models match the SQL (verification checklist in `DATABASE_DESIGN.md` §4 complete); seeds verified; auth works; no invented fields.

## Phase 3 — User Experience

- Onboarding (Module 01), Home (Module 02), Fraud Triage (Module 03), Golden Hour (Module 04), Guided Intake (Module 05).
- One primary question per intake step; field validation; save/resume.

**Acceptance:** each screen usable on a mid-range Android phone; invalid input rejected with friendly errors; Golden Hour renders instantly with preloaded verified content.

## Phase 4 — Evidence and Offline Capability

- Upload handling (validated types, size limits, metadata).
- IndexedDB persistence, connectivity detection, retry sync, idempotent operations, conflict handling, clear sync status, safe draft cleanup.

**Acceptance:** offline intake completes and syncs on reconnect without duplicates; no authenticated case data in a public service-worker cache.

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
