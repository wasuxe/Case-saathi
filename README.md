# CaseSaathi — India's Post-Fraud Dispute Copilot

> **One incident intake. Multiple accurate complaint drafts. One central case dashboard.**

CaseSaathi helps an Indian citizen who has experienced UPI or digital-payment fraud to document the incident once, generate structured complaint drafts, navigate verified official complaint channels, and track acknowledgements and follow-ups — in English and Hindi, mobile-first.

**Status: Phases 0–8 complete. Phase 9 (Deployment) not started.**
The working product in this repo is a **demo** — a hosted web app with simulated OTP, local demo storage, and no live database, SMS, storage, scheduler, or LLM connection. It is **not production-ready**. See [Demo vs production](#demo-vs-production) and [What is not live yet](#what-is-not-live-yet).

---

## What CaseSaathi is — and is not

CaseSaathi is an **information, documentation and case-management tool**. It is:

- ✅ a guided way to record what happened, once, and reuse it everywhere
- ✅ a generator of structured complaint drafts from the facts you enter
- ✅ a map of the verified official channels, with what to have ready and what acknowledgement to expect
- ✅ a dashboard that tracks filings, acknowledgements, timelines and follow-ups

It is **not**:

- ❌ a law firm, a bank, a police authority, or a government portal
- ❌ a money-recovery service, and it never promises fund recovery or guaranteed resolution
- ❌ an automatic complaint-submission platform — you file yourself, on the official channel; the app prepares and records

---

## Features

Nine modules, built phase by phase:

| # | Module | What it does |
|---|---|---|
| 01 | **Onboarding / Auth** | Phone + OTP sign-in (demo OTP `123456`, clearly labelled demo; no real SMS sent) |
| 02 | **Home Dashboard** | "I've been scammed" primary CTA, 1930 button, My Cases, locked RBI Ombudsman card |
| 03 | **Fraud Triage** | The 5 fraud categories exactly as seeded in `schema.sql` — no invented categories |
| 04 | **Golden Hour Actions** | Call 1930, contact your bank (SBI/HDFC verified numbers only, safe fallback for other banks), preserve evidence |
| 05 | **Guided Fraud Intake** | 8-step wizard (amount, date/time, UTR, beneficiary, bank + last-4, evidence, narrative, review), draft save/resume, English/Hindi toggle |
| 06 | **Document Generation** | 3 deterministic documents per case — bank complaint letter, cybercrime.gov.in draft, 1930 talking points — editable with version history, mark-ready gating |
| 07 | **Guided Filing** | 5 channel cards (bank, 1930, cybercrime portal, UPI HELP, RBI Ombudsman) with verified destinations, acknowledgement recording, timeline |
| 08 | **Case Dashboard** | Case number, ₹ amount, status chip, N-of-5 channel progress, next suggested action, full timeline |
| 09 | **Reminders + Education** | Product follow-ups (bank +7d, UPI +3d, portal +10d, 1930 +10d) and RB-IOS window reminders; Know Your Rights and Scam Advisories from verified sources only |

Cross-cutting behaviour:

- **Server-side validation is enforced** — amount must be > 0, UTR 1–50 alphanumeric, beneficiary a `name@bank` UPI ID or 9–18 digit account number, last-4 exactly 4 digits, narrative 20–5000 characters. Drafts may leave fields empty, but a malformed value is rejected.
- **RB-IOS gating** — the Ombudsman channel and ombudsman/NPCI documents stay locked until all four eligibility gates pass (covered entity, bank-first with proof, 30-day/longer wait, 90-day window), with computed window dates shown.
- **Offline-first drafts** — drafts and evidence metadata persist on the phone and sync later; sync is idempotent via a stable client key.
- **Evidence** — metadata only in the demo (name, type, size, time), with server-side type/size rules. File upload needs a storage provider.

---

## Demo vs production

| Capability | Demo (what exists now) | Production target (Phase 9) |
|---|---|---|
| App | Hosted fullstack web app (artifact), TypeScript throughout | Next.js App Router + TypeScript strict + Tailwind on Vercel |
| Database | Demo storage in the app; no live PostgreSQL | PostgreSQL + Prisma, migrations from `schema.sql` |
| Auth | Simulated phone + demo OTP `123456` | Firebase Auth or a verified Indian SMS provider |
| Evidence files | Metadata only | Private Firebase Storage / S3 with signed URLs |
| Narrative rewrite | Deterministic stub — narrative shown as written, `generated_by_ai: false` | Gemini Flash-Lite (demo-only free tier) or a paid tier with no-training terms; LLM receives **only** `narrative_raw`, never amounts/UTR/beneficiary/statutory mappings |
| Reminders | Computed and listed in-app; nothing is ever marked "sent" | Scheduler (Vercel Cron or equivalent) + Web Push |
| Filing | Links + manual acknowledgement recording; no auto-submission, ever | Same — filing is always manual, on the official channel |

**Rule followed in every delivery:** the form is named first — demo, prototype, or live. A code check is a code check; live-tested means the real action ran.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  CaseSaathi (mobile-first PWA, English + Hindi)                 │
│                                                                 │
│  Onboarding → Home → Triage → Golden Hour → Intake wizard       │
│        │                                                        │
│        ├─ Documents ── deterministic templates + narrative-only │
│        │               LLM (stub until a key is configured)     │
│        ├─ Channels ─── bank / 1930 / portal / UPI HELP /       │
│        │               Ombudsman (RB-IOS gated)                 │
│        ├─ Dashboard ── cases, progress, timeline               │
│        └─ Reminders ── product follow-ups + RB-IOS window      │
│                                                                 │
│  Server actions (TypeScript) — validation, gating, documents,   │
│  reminders. The server is the enforcement point; the client     │
│  only helps.                                                    │
└─────────────────────────────────────────────────────────────────┘
        │  (production target)
        ▼
  PostgreSQL (Prisma) · SMS/OTP provider · private object storage
  Scheduler + Web Push · Gemini (server-side secret only)
```

**Design principles**

- **Never invent.** No database structures, legal provisions, official numbers, or regulatory procedures are invented. Every factual claim traces to `docs/REGULATORY_SOURCE_REGISTER.md` (S1–S15).
- **Deterministic first.** Documents are generated from validated structured fields. The LLM touches only the raw narrative — it must preserve meaning, organise chronologically, improve grammar, and invent nothing.
- **Gated, not automatic.** RB-IOS escalation is a checklist, never a suggestion. Reminders are product recommendations, never regulatory deadlines.
- **Privacy by design.** Only the last 4 digits of an account are stored, never a full account number. Sensitive fields (UTR, beneficiary, last-4) are encrypted at the application layer (AES-256-GCM) in production. Nothing sensitive is logged.

Full architecture: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · Security threat model: [`docs/SECURITY_THREAT_MODEL.md`](docs/SECURITY_THREAT_MODEL.md)

---

## Tech stack

- **Language:** TypeScript (strict) throughout the app and backend modules. SQL is used only for the schema and migrations; CSS and docs are the only other languages.
- **Production target:** Next.js App Router, Tailwind CSS, Workbox PWA, IndexedDB offline drafts, Next.js API routes, PostgreSQL + Prisma, phone OTP auth, private object storage, Web Push + Vercel Cron, Vercel hosting.
- **Demo build:** hosted fullstack web app with its own frontend, server actions, and storage — the same TypeScript logic, without the live infrastructure above.
- **LLM (demo-only, no key configured):** Gemini Flash-Lite free tier via Google AI Studio. Free-tier content may be used by Google to improve products and may be read by reviewers — so **no real victim narrative is ever sent to it**. The key, when one exists, lives only as a server-side environment secret, never in chat, code, or this repo.

---

## Project structure

```
.
├── README.md                      # this file
├── schema.sql                     # supplied PostgreSQL schema — the single source of truth
├── prisma/
│   ├── schema.prisma              # Prisma schema generated from schema.sql (12 models, 6 enums)
│   ├── seed.sql / seed.ts         # idempotent seeds (5 fraud categories, SBI + HDFC only, with provenance)
│   └── migrations/
│       ├── 0001_init/             # schema.sql verbatim (partial index in raw SQL)
│       └── 0002_widen_encrypted_columns/   # QUEUED, UNAPPLIED — widens 4 encrypted columns to TEXT (FLAG F9)
├── backend/                       # TypeScript modules — source of truth for rules
│   ├── auth.ts                    # phone normalisation, OTP, rate limits, lockout
│   ├── cases.ts                   # case numbers, validation, status transitions, RB-IOS checklist
│   ├── documents.ts               # deterministic templates, narrative stub, versioned edits, gating
│   ├── encryption.ts              # AES-256-GCM envelopes, versioned, key from server env only
│   └── reminders.ts               # 7/3/10-day follow-ups, RB-IOS windows, duplicates, retry/backoff
├── docs/
│   ├── PRODUCT_SPEC.md            # vision, boundary, the 9 modules, verified rules
│   ├── ARCHITECTURE.md            # production target vs demo, decisions ADR-001–ADR-008
│   ├── REGULATORY_SOURCE_REGISTER.md   # S1–S15, official URLs, dates accessed
│   ├── DATABASE_DESIGN.md         # verified-with-flags, field inventory, FLAGS F1–F9
│   ├── DATA_DICTIONARY.md         # all 97 columns, sensitivity-classified
│   ├── API_CONTRACTS.md           # REST contracts, error codes, rate limits, not-allowed list
│   ├── DESIGN_TOKENS.md           # calm mobile-first tokens, 44px touch targets, EN/HI
│   ├── SECURITY_THREAT_MODEL.md   # assets, trust boundaries, threats T1–T10
│   ├── OFFLINE_SYNC_DESIGN.md     # IndexedDB stores, idempotent outbox, conflict rule
│   ├── DOCUMENT_GENERATION.md     # templates, narrative-only LLM design, versioning, gating
│   ├── SEED_MANIFEST.md           # provenance for every seeded row
│   ├── PHASE_3_FIX_SPEC.md        # two-tier validation fix (approved, applied, 8/8 re-probe passed)
│   ├── QUALITY_REVIEW.md          # Phase 8 independent review — findings by severity
│   └── IMPLEMENTATION_PLAN.md     # Phases 0–9 with acceptance contracts
├── .agents/skills/                # six project skills
└── .agents/agents/                # five specialist agent definitions
```

---

## Database

Derived strictly from the supplied `schema.sql` — nothing invented, nothing silently redesigned.

- **12 tables:** `users`, `bank_accounts`, `bank_directory`, `fraud_categories`, `fraud_cases`, `evidence`, `generated_documents`, `complaint_channels`, `case_timeline`, `reminders`, `audit_log`, `scam_advisories`
- **6 enums:** `case_status`, `evidence_type`, `document_type`, `channel_type`, `channel_status`, `reminder_status`
- **97 columns**, **13 foreign keys** (5 `ON DELETE CASCADE`), **8 indexes** (including a partial index on pending reminders), **5 unique constraints**
- **Seed data:** 5 fraud categories; `bank_directory` seeded with **SBI and HDFC only** — the only two banks whose numbers were verified on their own sites, each with source URL and verification date
- **Migrations:** `0001_init` mirrors `schema.sql` verbatim. `0002_widen_encrypted_columns` is **drafted and queued, unapplied** — AES-256-GCM envelopes (~112 chars for a 15-char UPI ID) do not fit the `VARCHAR(50)/(100)/(4)` encrypted columns, so they must be widened to `TEXT` before encrypted values can be stored live (FLAG F9). No live PostgreSQL exists yet, so no migration has been applied.

See [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) for the verification checklist and FLAGS F1–F9.

---

## Verified rules this project is built on

From Phase 0 research (official sources first — cybercrime.gov.in, npci.org.in, rbi.org.in, meity.gov.in, SBI/HDFC own sites; accessed 29 Nov 2026 IST):

1. **No "file three complaints" rule.** Bank first for fraud; UPI HELP is for pending/failed/merchant issues (and redirects fraud to the bank); NPCI/UDIR/URCS is a back-end mechanism, not a user filing.
2. **Bank first, then RBI Ombudsman — only if eligible.** RB-IOS 2026 (in force 1 Jul 2026): prior bank complaint with proof, 30 days without a reply (or the longer RBI/NPCI/Card Network timeline) or an unsatisfactory reply, then within 90 days. Covered entities only. A 1930/portal report alone does not satisfy the bank-first gate.
3. **7 / 3 / 10-day reminders are product recommendations**, not regulatory deadlines.
4. **No statutory section numbers** in templates — IT Act 66/66C/66D and BNS/BNSS sections were not verified on an official source, so seeded `it_act_sections` values are marked unverified and never printed in documents.
5. **Only SBI and HDFC bank numbers are verified** (from their own sites). Every other bank is unverified — the app shows the safe fallback, never an invented number.
6. **1930** is the toll-free 24×7 national helpline for financial cyber fraud; **112** is the emergency number; the cybercrime portal complaint is routed to State/UT police.

Full source register: [`docs/REGULATORY_SOURCE_REGISTER.md`](docs/REGULATORY_SOURCE_REGISTER.md)

---

## Try the demo

The demo app is a hosted web app (not in this repo — the repo holds the docs, schema, and backend modules; the app itself is the hosted build).

1. Open the app and sign in with any Indian mobile number and the demo OTP **`123456`** (labelled demo in the app; no real SMS is sent).
2. Tap **"I've been scammed"** → pick a fraud category → follow the Golden Hour actions.
3. Complete the 8-step intake wizard — try saving a draft with amount `0` or a bad UTR and watch it get rejected server-side.
4. Open the case → **Documents** (generate, edit, mark ready) → **Channels** (record a bank filing with a reference) → **Reminders** (follow-ups auto-created) → **Know Your Rights**.

It ships empty — no fake cases, no fake data.

---

## Project status

| Phase | Scope | Status |
|---|---|---|
| 0 | Discovery and research | ✅ Complete |
| 1 | Architecture and engineering foundation | ✅ Complete |
| 2 | Database and core backend | ✅ Complete (static work only — no live PostgreSQL) |
| 3 | User experience (Modules 01–05) | ✅ Complete — validation defect found and fixed (8/8 re-probe passed) |
| 4 | Evidence and offline capability | ✅ Complete |
| 5 | Document intelligence | ✅ Complete — deterministic documents, narrative stub, version history |
| 6 | Filing and case management | ✅ Complete — channels, dashboard, timeline, RB-IOS checklist |
| 7 | Reminders and educational features | ✅ Complete — follow-ups, window reminders, rights/advisories |
| 8 | Independent quality review | ✅ Complete — **no critical finding open, E2E 10/10 pass** |
| 9 | Deployment | ⏳ Not started — needs hosting + provider decisions |

Phase 8 findings (full report: [`docs/QUALITY_REVIEW.md`](docs/QUALITY_REVIEW.md)):

- **Medium:** M1 no owner-scoping/IDOR in the demo artifact (live route layer must enforce); M2 sensitive fields plaintext in the demo DB (F5/F9); M3 no visible focus indicators; M4 some secondary buttons below the 44px token.
- **Low:** L1 "portal report is not itself an FIR" stated too flatly; L2 re-sign-in created a duplicate profile row; L3 document amounts unformatted; L4 documents English-only; L5 `TEST_STRATEGY.md` and `docs/DECISIONS/` outstanding; L6 demo OTP public by design with no rate limiting in the artifact.
- **Domain accuracy:** 1 mismatch only (L1). Every number, link, window, and stat matched the source register.

---

## What is not live yet

- No live PostgreSQL — migrations `0001` + `0002` unapplied; no seed run against a real database.
- No SMS/OTP provider, no storage bucket, no scheduler/Web Push provider.
- No Gemini API key — the demo LLM rewrite path is untested by design.
- No live test suite (IDOR, log-audit, upload), no Lighthouse or automated accessibility scans — those are Phase 9 work.
- `docs/TEST_STRATEGY.md` and `docs/DECISIONS/` are still outstanding.

---

## Skills and agents

Six project skills in `.agents/skills/` — `india-cyberfraud-domain`, `security-privacy-engineering`, `nextjs-pwa-engineering`, `deterministic-document-engine`, `accessible-mobile-design`, `quality-release-engineering` — each with purpose, rules, inputs, outputs, validation criteria, and things it must never do.

Five specialist agent definitions in `.agents/agents/` — `domain-research`, `security-review`, `frontend-implementation`, `backend-implementation`, `qa-automation`.

---

## Contributing

This is a correctness-first project. The rules that apply to every change:

1. **Never invent** database structures, legal provisions, official numbers, or regulatory procedures. Verify against an official source or flag it unverified.
2. **Never promise recovery.** No template, screen, or message may promise a refund, a hold, or a guaranteed resolution.
3. **Server is the enforcement point.** Validation, gating, and status transitions are enforced server-side; the client only helps.
4. **Never declare a feature complete without evidence.** Each phase has an acceptance contract in `docs/IMPLEMENTATION_PLAN.md` — what was implemented, files changed, tests run, known issues, security implications, remaining dependencies.
5. **Secrets never in chat, code, or this repo.** API keys live only as server-side environment secrets.

---

## Disclaimer

CaseSaathi is an educational and case-management tool. It is not legal advice, not a substitute for reporting to your bank, 1930, or cybercrime.gov.in, and it does not guarantee any outcome. If you have lost money to fraud, contact your bank immediately and call **1930**.
