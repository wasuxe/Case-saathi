# CaseSaathi — Document Generation Design

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 5 — Document Intelligence
**Date:** 29 November 2026 (IST)
**Status:** Design + demo implementation. No live LLM, no live Postgres, no live
submission. The narrative service runs on the deterministic stub until a
Gemini API key is configured as a server-side environment secret (none exists
yet).

---

## 1. What Phase 5 builds

Three deterministic, editable complaint drafts generated from one intake
(Module 06), plus the narrative-only LLM service design and the version
history that makes edits safe:

1. **Bank complaint letter** — to the user's bank (branch manager /
   grievance officer).
2. **Cybercrime complaint draft (NCRP draft)** — text the user files
   themselves on https://www.cybercrime.gov.in.
3. **1930 helpline talking points** — what to say on the call to 1930
   (toll-free, 24×7).

Two further document types exist in the engine but are **gated**, never
generated on request:

- `ombudsman_escalation` — RB-IOS 2026 escalation draft.
- `npci_dispute_draft` — UPI HELP in-app dispute note (pending / failed /
  merchant issues only — **not** a fraud filing, FLAG F2).

The reference implementation is `backend/documents.ts` (Phase 2, pure
functions, no DB calls, no LLM calls). The demo app (artifact slug
`casesaathi`) implements the same rules in its own server actions.

## 2. Deterministic templates — the hard rule

All structured fields populate **directly from the validated case record**.
Nothing is invented:

| Field | Source | If missing |
|---|---|---|
| Amount lost | `fraud_cases.amount_lost` | Document cannot be generated — amount is required by validation |
| Transaction date | `fraud_cases.transaction_datetime` | `[TO BE FILLED — transaction date]` placeholder, blocks "ready" |
| Fraud category | `fraud_categories.display_name` | Category is required at intake |
| Bank name | `bank_accounts.bank_name` | `[TO BE FILLED — bank name]` placeholder, blocks "ready" |
| Account last-4 | `bank_accounts.account_last4` (last 4 only) | `[TO BE FILLED — last 4 digits]` placeholder |
| Case number | Generated `FR-YYYY-NNNN` | Always present |
| User name / phone | `users` | Name placeholder if not supplied; phone from verified OTP session |
| Bank / NCRP reference numbers | Supplied by the user **after filing** | `[TO BE FILLED — fill in after filing]` placeholder, blocks "ready" |

**No document may promise recovery, a hold, or a refund.** Every document
states plainly that registering a complaint does not guarantee recovery.
No automated submission: every document tells the user to file it
themselves on the official channel. CaseSaathi never files on the user's
behalf.

### 2.1 What is never in a document

- **Statutory sections — never.** `fraud_categories.it_act_sections` is
  UNVERIFIED seed data (FLAG F1). The templates have no slot for it, the
  lookup API does not return it, and `backend/documents.ts` never inserts
  it. No IT Act / BNS / BNSS section number appears in any generated
  document.
- **Acknowledgement / reference numbers** — stay blank until the user
  supplies them after filing on the official channel.
- **Full account numbers** — never stored, never printed. Only the last 4
  digits, and only to the owning user.
- **UTR / beneficiary identifiers** — these are case evidence, not
  document content, except where the user explicitly needs them for the
  bank letter's transaction details (the 1930 talking points tell the user
  to *have* the UTR ready, not to print it in the draft). They are never
  sent to the LLM (see §3).
- **Unverified bank numbers, unverified timelines, NCRP acknowledgement
  prefixes, e-Zero FIR** — none of these appear (PRODUCT_SPEC §11).

## 3. Narrative-only LLM service

### 3.1 The boundary (absolute)

The LLM receives **only** `narrative_raw` — the user's own words about
what happened. It must **never** receive:

- amounts, currency
- UTR / reference numbers
- beneficiary UPI IDs or account identifiers
- bank names, account last-4
- statutory mappings or section numbers
- case numbers, phone numbers, names, or any other case field

`backend/documents.ts` enforces this **by construction**:
`rewriteNarrativeStub(narrativeRaw: string)` takes a single string — it
cannot receive structured fields. Any future LLM service must keep the
same single-string signature.

### 3.2 What the LLM may do

- Preserve the original factual meaning.
- Organise events chronologically.
- Improve grammar and clarity.
- Nothing else.

### 3.3 What the LLM must never do

- Invent information, dates, names, or amounts.
- Add legal assertions or statutory sections.
- Add events, people, or transactions the user did not describe.
- Change the meaning of what the user said.

The generated narrative is inserted into the template and shown for user
review **before** anything is saved as a document. The user can edit it;
every saved edit increments `content_version` (§4).

### 3.4 Provider decision (2026-11-29, user chose option C)

**Gemini Flash-Lite free tier via Google AI Studio, DEMO ONLY.**

- **Privacy flag (absolute):** free-tier content may be used by Google to
  improve its products and may be read by reviewers. **No real victim
  narrative is ever sent to it.** The demo LLM path runs only on clearly
  labelled sample narratives, never on a real user's narrative without a
  configured key — and even with a key, the free tier must not be used for
  real victim narratives; a paid tier with no-training terms would be
  required for live use, and that is a separate decision for Phase 9.
- **No API key exists yet.** No key in chat, in code, or in the repo. A key
  lives only as a server-side environment secret when a live build starts.
- **Until a key is configured server-side**, the narrative service uses the
  deterministic stub: the narrative is returned as written
  (`generated_by_ai: false`), and the app says so plainly on the Documents
  screen ("narrative as written — no AI rewrite yet").
- **Demo LLM rewrite (when a key exists):** labelled "demo rewrite" on
  sample narratives only, with the same §3.2/§3.3 prompt rules and the
  §3.1 input boundary. The rewritten text is shown next to the original so
  the user can compare and reject it.
- Cost note: a narrative is at most 5,000 characters (~1,250 tokens), so a
  rewrite is a fraction of a cent on paid tiers; the free tier is $0. Prices
  were checked as third-party summaries in Nov 2026 — re-verify on the
  official pricing page before budgeting.

### 3.5 Failure behaviour

If the LLM provider is unavailable, the service degrades to the stub
(narrative as written, `generated_by_ai: false`) and says so. It never
fakes a rewrite and never blocks document generation — the deterministic
templates work with the narrative as written.

## 4. Editor and version history

- Every document is editable in the app. The user reviews the generated
  text, edits it, and saves.
- **Every saved edit increments `content_version` by 1.** The previous
  content is preserved as a history entry (previous version number,
  previous content, edited timestamp) — `backend/documents.ts`
  `editDocument()` returns both the new document and the history entry.
- History is kept **app-side** (FLAG F8c): `generated_documents` in the
  SQL has `content_version` as a single integer and no history table, so
  the API layer writes the pre-edit content to a history record before
  overwriting, until the schema owner adds a history table.
- History is shown in the app per document (version number + edited time),
  so the user can see what changed. The demo app keeps history in its own
  demo storage alongside the document.
- Empty content cannot be saved (`VALIDATION_ERROR`).

## 5. Ready for filing — the gate

A document may be marked ready for filing **only** when every mandatory
placeholder is filled. `missingFieldsForFiling()` returns the missing
fields; a non-empty list blocks the mark-ready action with a
`VALIDATION_ERROR` naming the missing fields.

Mandatory, per document:

| Document | Mandatory before ready |
|---|---|
| Bank complaint letter | Bank name; bank reference number (filled in after filing); no `[TO BE FILLED]` placeholders left in the text |
| NCRP draft | NCRP reference number (filled in after filing on cybercrime.gov.in); no placeholders left |
| 1930 talking points | No mandatory references — the talking points are usable as soon as the case exists (amount, date, category are present by validation) |

"Ready" means "complete enough to file", not "filed", and not "will
succeed". Filing itself is Module 07 (Phase 6) and is always done by the
user on the official channel.

## 6. Gated documents stay gated (FLAG F3)

`ombudsman_escalation` and `npci_dispute_draft` are generated only through
`generateGatedDocument()`, which runs the RB-IOS 2026 eligibility checklist
(`checkRbIosEligibility()` in `backend/cases.ts`) first:

1. Covered entity?
2. Bank-first complaint with proof?
3. 30-day / longer-timeline test (or unsatisfactory reply)?
4. 90-day window (and within the Limitation Act, 1963 period)?

If any gate fails, generation is refused with `GATED_CHANNEL` and the list
of unmet gates, and the app shows the document as locked with the
checklist. A 1930 / portal report alone never satisfies gate 2. The
`npci_dispute_draft` is the UPI HELP in-app note — it is not a fraud
filing and its text says so.

## 7. Pipeline (per API_CONTRACTS §7)

Load template → retrieve validated structured case data → rewrite
`narrative_raw` via the server-side narrative service (stub until a key is
configured) → insert into template → validate required placeholders →
highlight missing information → present for user review → persist.
Every step is server-side; the client never assembles a document from raw
fields, and the client never calls the LLM.

## 8. Security and privacy

- Sensitive fields (UTR, beneficiary identifiers, account last-4) are
  encrypted at the app layer (FLAG F5, AES-256-GCM) before storage and
  decrypted only server-side for the owning user. They are never logged,
  never returned in list responses, and never sent to the LLM.
- No API key, OTP, token, or secret is stored in the repo, in the app's
  demo storage, or in any document. The Gemini key, when it exists, is a
  server-side environment variable only.
- Document content is the owning user's data only; cross-user access is
  refused (`FORBIDDEN`, same response whether the document exists or not).
- The demo app stores documents in its own demo storage; nothing is
  submitted to any official channel from the app.

## 9. What is still not live (honest limits)

- No live Postgres — migration 0001 unapplied, migration 0002
  (FLAG F9, widen encrypted columns to TEXT) queued/unapplied.
- No Gemini API key configured — narrative service is the deterministic
  stub; any demo LLM rewrite needs a key as a server-side secret first.
- No storage provider — documents live in demo storage; no signed-URL
  PDF export yet (`pdf_url` stays empty until a storage provider exists).
- No live submission — documents are drafts the user files themselves.
- Real multi-device version-history conflicts are untested (no live
  backend); the demo keeps history per document in local demo storage.
