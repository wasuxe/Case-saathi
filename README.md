# CaseSaathi — India's Post-Fraud Dispute Copilot

**Status:** Phase 0 pack only — research, specification, architecture, and project scaffolding. **No app is live. Nothing here is production-ready or tested live.** The database is blocked (no `schema.sql` was supplied).

## What this is

One incident intake. Multiple accurate complaint drafts. One central case dashboard.

CaseSaathi helps an Indian citizen who has experienced UPI or digital-payment fraud to document the incident once, generate structured complaint drafts, navigate verified official complaint channels, and track acknowledgements and follow-ups — in English and Hindi, mobile-first.

CaseSaathi is an information, documentation and case-management tool. It is **not** a law firm, a bank, a police authority, a money-recovery service, or an automatic government complaint-submission platform. It never promises fund recovery or guaranteed complaint resolution.

## Files in this pack

| File | What it is |
|---|---|
| `docs/PRODUCT_SPEC.md` | Product vision, boundary, the 9 modules, verified-rules summary, reminders and RB-IOS gating, open items |
| `docs/ARCHITECTURE.md` | Honest architecture: production target (Next.js + Prisma + Postgres on Vercel) vs what this environment builds (hosted web app / artifact fullstack); demo-vs-live mapping; decisions ADR-001–ADR-008 |
| `docs/REGULATORY_SOURCE_REGISTER.md` | Source register S1–S15 with URLs, dates accessed (29 Nov 2026 IST), findings, where used |
| `docs/DATABASE_DESIGN.md` | **BLOCKED** — no schema designed; expected table names only; SBI/HDFC-only seed rule; verification checklist for when `schema.sql` arrives |
| `docs/IMPLEMENTATION_PLAN.md` | Phases 0–9; Phase 0 acceptance contract filled in; Phase 1 readiness: schema-independent scaffolding only |
| `.agents/skills/*/SKILL.md` | Six project skills (see below) |
| `.agents/agents/*` | Five specialist agent definitions (see below) |

## Verified rules this project is built on

From the Phase 0 research report (accessed 29 Nov 2026 IST, official sources first):

1. **No "file three complaints" rule.** Bank first for fraud; UPI HELP is for pending/failed/merchant issues (and redirects fraud to the bank); NPCI/UDIR/URCS is a back-end mechanism, not a user filing.
2. **Bank first, then RBI Ombudsman — only if eligible.** RB-IOS 2026 (in force 1 Jul 2026): prior bank complaint with proof, 30 days without a reply (or the longer RBI/NPCI/Card Network timeline) or an unsatisfactory reply, then within 90 days. Covered entities only.
3. **7 / 3 / 10-day reminders are product recommendations**, not regulatory deadlines.
4. **No statutory section numbers** in templates — IT Act 66/66C/66D and BNS/BNSS sections were not verified on an official source.
5. **Only SBI and HDFC bank numbers are verified** (from their own sites). Every other bank is unverified — show the safe fallback, never invent a number.

Full research: `~/workspace/research_notes/casesaathi-phase0/report.md`

## Skills

- `india-cyberfraud-domain` — verified Indian cyber-fraud procedures and routing rules
- `security-privacy-engineering` — threat model, encryption, audit logging, secret handling
- `nextjs-pwa-engineering` — Next.js App Router + PWA implementation (production target)
- `deterministic-document-engine` — deterministic templates, narrative-only LLM boundary
- `accessible-mobile-design` — mobile-first, accessible, calm-under-stress design
- `quality-release-engineering` — testing strategy, release gates, acceptance contracts

## Agents

- `domain-research` · `security-review` · `frontend-implementation` · `backend-implementation` · `qa-automation` — in `.agents/agents/`, each narrowly defined.

## Blockers

1. **`schema.sql` not supplied** — all database work is blocked. Do not invent tables or fields. Phase 1 may proceed with schema-independent UI scaffolding only.
2. Open research follow-ups (see `docs/PRODUCT_SPEC.md` §13): NCRP acknowledgement prefixes, NCRP form flow, e-Zero FIR, RBI TAT Annex day-counts, liability caps, non-SBI/HDFC bank numbers, IT Act/BNS/BNSS sections.
3. No live accounts exist: no SMS/OTP provider, no LLM key, no storage bucket, no scheduler/host. Tokens only when a live build starts — never in chat or code.

## Next step

Supply the complete PostgreSQL `schema.sql` to unblock Phase 2, or say "start Phase 1 scaffolding" to proceed with schema-independent UI work only.
