# CaseSaathi — Independent Quality Review (Phase 8)

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 8 — Independent Quality Review
**Date:** 29 November 2026 (IST)
**Reviewer:** independent review pass over Phases 0–7 (repo code + demo app).
**Scope:** security audit, domain accuracy re-check (S1–S15), UX + accessibility review,
backend review, E2E 10-step journey, performance/accessibility notes.
**Verdict: NO CRITICAL finding open. The demo is not production-ready** — the open
medium findings below (owner-scoping, plaintext demo storage, F9) are live-readiness
blockers for Phase 9, not demo defects. Nothing in this review was fixed by an
artifact edit: no finding met the "critical, safely fixable" bar, so all findings
are recorded here with severity and an owner instead of being silently patched.

## How the review was done

- Read in full: `docs/PRODUCT_SPEC.md`, `docs/API_CONTRACTS.md`,
  `docs/SECURITY_THREAT_MODEL.md`, `docs/REGULATORY_SOURCE_REGISTER.md`,
  `docs/DATABASE_DESIGN.md`, `docs/IMPLEMENTATION_PLAN.md` (Phases 0–7),
  `backend/*.ts` (auth, cases, documents, encryption, reminders).
- Probed the demo app (artifact slug `casesaathi`) through its published server
  actions (`artifact.invoke_action`), not through the client wizard alone — every
  E2E step below was driven at the action level, and every rejection was confirmed
  by the server's error, not by a client message.
- Read the artifact's server and client source read-only for the audit (validation
  module, logging, copy, links, touch targets, focus styles, Hindi coverage).
  No artifact file was edited; no `bun run build` was run.
- Baseline before probing: one user case (id 4, FR-2026-0004) and one profile.
  All probe cases (ids 9, 10) and their documents, evidence, filings, reminders
  and timeline events were deleted afterwards; final `getState` shows only the
  user's case 4 and profile. User data untouched.
- What was NOT checked: no live PostgreSQL, no live OTP/SMS, no live LLM call,
  no live storage upload, no scheduler/Web Push, no Lighthouse run, no PWA
  install test, no real service-worker run, no multi-user test (the demo is
  single-user by design). None of those is claimed here.

## 1. Findings by severity

### Critical — none

No critical security finding is open. No finding in this review required an
emergency artifact fix.

### Medium

**M1 — No owner-scoping / IDOR enforcement in the demo artifact (live-readiness).**
The artifact's server actions accept a `caseId` with no session token and no
ownership check, and `getState` returns every case with UTR/beneficiary in
full. In the demo this is by design — there is one user, no sessions, no
second account to cross into — so no cross-user access could be demonstrated
or exploited here. But the live API route layer has no enforcement yet either:
`API_CONTRACTS.md` §12–13 and threat model T1 require owner-scoped routes
with IDOR-safe 403s, and that enforcement is still unimplemented and
untested. **Owner for Phase 9:** implement owner-scoping in the route layer
and add the Phase 8 IDOR test suite (second-user probe must get 403, with no
existence oracle) before any live use. Severity is medium only because the
demo is single-user and the gap is already documented in the threat model
(T1 residual risk: medium).

**M2 — Sensitive fields are stored in plaintext in the demo DB (FLAG F5/F9).**
`getState` returns `utr`, `beneficiary`, `last4` and `narrative` in full,
and the demo database (`app.db`) holds them unencrypted. The repo's
`backend/encryption.ts` implements AES-256-GCM correctly and refuses to
truncate (FLAG F9), but the artifact does not use it — and could not, because
the SQL columns are too small for the envelopes (migration 0002, widen to
TEXT, is drafted and queued, UNAPPLIED; no live Postgres exists). The demo
makes no encryption claim: `DATA-PLAN.md` explicitly rejects "do not claim
encrypted storage is working live — demo storage only". **Owner for Phase 9:**
apply migration 0002 against the live database, pair it with the
`COLUMN_WIDTHS` update in `backend/encryption.ts`, re-run the Phase 2 smoke
test, and only then store encrypted values. Until then, no real victim data
may be put in the demo.

**M3 — No visible focus indicators anywhere in the UI.**
Zero `focus:` / `focus-visible` classes in `client/src/App.tsx` and
`client/src/theme.css`. `DESIGN_TOKENS.md` promises focus states, and WCAG
2.4.7 (Focus Visible) requires them. Keyboard and switch users currently
cannot see which control is focused. Primary buttons, inputs and links are
otherwise well labelled (75 `aria-label` / `role="alert"` / `<label>`
occurrences). **Fix candidate:** add a global `:focus-visible` outline rule
in `theme.css` (accent-colour outline, 2–3 px, offset) — a small, safe
artifact edit; not done in this review phase because it is not critical.

**M4 — Secondary pill buttons are below the 44 px touch-target token.**
`DESIGN_TOKENS.md` requires 44 px minimum touch targets. Primary buttons
pass (`py-3`, ≈48 px) and inputs are `py-2/py-3` with 16 px text. But these
interactive controls have no vertical padding and are ≈22–26 px tall:
- "Mark as acknowledged / resolved / rejected" status buttons on channel
  cards (`rounded-full border … px-4 text-[14px]`, no `py`).
- Dismiss / Cancel buttons on reminder cards (same pattern).
- The English/हिन्दी language toggle in the header and on the OTP screen
  (`rounded-full … px-4 text-[15px]`, no `py`).
Status chips that look the same are non-interactive spans, so they are not
affected. **Fix candidate:** add `py-2.5 min-h-[44px]` (or equivalent) to
those three button patterns — a small, safe artifact edit; not done in this
review phase because it is not critical.

### Low

**L1 — "Portal complaint is not itself an FIR" stated as flat fact.**
Home copy and the NCRP draft say: "A portal report is routed to police — it
is not itself an FIR." `PRODUCT_SPEC.md` §11 lists this as an open item
("phrase cautiously until the portal's own wording is verified", research
report §7.4). The statement is consistent with the secondary consensus, but
it is presented as a verified portal fact. **Fix:** soften to "A portal
report is routed to the concerned police authority for action" until the
portal's own wording is verified, or verify it and add a source row.

**L2 — Re-sign-in creates a duplicate profile row.**
`saveProfile` with the same phone/name (demo OTP 123456) created profile
id 2 alongside the baseline profile id 1; `getState` then returns id 2.
Demo-only, same data, no user impact — but the live `users.phone_number`
UNIQUE constraint means the production adapter must upsert by phone, not
insert. **Fix:** upsert on `phone_number` in the profile save path.

**L3 — Document amounts are unformatted ("INR 12500").**
Generated documents render the amount as `INR 12500` (raw decimal string,
no Indian grouping, no decimals), while the dashboard shows Indian-grouped
₹ amounts (e.g. ₹12,500). Cosmetic inconsistency only; the figure itself
is correct. **Fix:** format document amounts with Indian grouping
(`fmtINR`) when the document templates are next touched.

**L4 — Generated documents are English-only.**
The UI is fully bilingual (English/Hindi toggle, 201 `lang === "hi"` uses),
but the three generated documents have no Hindi template. The spec's Hindi
requirement (§6) is about the interface, so this is an observation, not a
breach. **Owner for Phase 9:** decide whether Hindi document templates are
in scope for launch; do not machine-translate legal-adjacent text without
review.

**L5 — `docs/TEST_STRATEGY.md` and `docs/DECISIONS/` still outstanding.**
Carried since Phase 1. The test strategy the contracts point to
(`API_CONTRACTS.md` §13) does not exist yet, and ADRs live only inside
`ARCHITECTURE.md` §8 and the plan, not as `docs/DECISIONS/` files.
**Owner for Phase 9:** write both before deployment; the Phase 8 E2E results
in §3 below are the seed for the test strategy.

**L6 — Demo OTP is public by design, with no rate limiting in the artifact.**
OTP `123456` is shown on screen and hard-coded in the client and server
(`server/src/actions.ts`); `saveProfile` enforces no attempt limit, expiry,
or lockout. `backend/auth.ts` implements all of those correctly, but the
artifact does not use it. Recorded as a demo limitation, not a live finding:
the demo OTP flow must never ship live, and the live adapter must use
`backend/auth.ts` limits (5/hour per number, 3/15 min per IP, 5 attempts,
15-minute lockout, 10-minute expiry, one-time use).

## 2. Security audit (detail)

| Check | Method | Result |
|---|---|---|
| Server-side validation enforcement | Re-probed via `saveDraft` action | PASS — amount `"0"`, UTR `"bad utr!!"`, beneficiary `"not-a-upi-id"`, 9-char narrative all rejected with the `backend/cases.ts` messages; valid + partial drafts saved (see §3). Single shared module `server/src/validation.ts` imported by server and client — rules cannot drift. |
| IDOR / cross-user access | Code + action review | NOT TESTABLE in demo (single user, no sessions). Actions take `caseId` with no ownership check (M1). Live route layer must enforce it. |
| Encryption handling | Code review + `getState` | CONFIRMED NOT CLAIMED LIVE. No encrypted value is stored live anywhere; demo stores plaintext (M2); repo module refuses to truncate (F9). No key exists in repo, app, or chat. |
| Logging of sensitive values | Grep `console.*` in `server/src` + `client/src` | PASS — zero `console.*` calls in the artifact source. No UTR/beneficiary/account/OTP can reach a log from this code. (Log-audit test for the live route layer is still outstanding — threat model item 7.) |
| Upload validation | `addEvidence` action probes | PASS — `.exe` rejected with allowed-types message; 11 MB PNG rejected (10 MB limit); valid PNG metadata saved (id 2). Server-side `checkEvidenceFile` mirrors the contract (JPEG/PNG/WebP ≤10 MB, MP3/M4A/OGG ≤25 MB, PDF ≤10 MB). No file bytes are stored (metadata only). |
| Auth abuse | Code review + wrong-OTP probe | DEMO LIMITATION (L6). Wrong OTP `000000` rejected; correct demo OTP `123456` accepted. No rate limiting in the artifact. `backend/auth.ts` limits are correct but unused by the demo. |
| Secrets in code/chat/client | Grep for keys/fetch/LLM calls | PASS — no API key, token, or secret in the repo or artifact; no `fetch(` to any LLM/provider in server or client; Gemini appears only in a comment in `server/src/documents.ts`. No real victim narrative is sent to any LLM; `generated_by_ai: false` everywhere. |
| LLM boundary | Code + document inspection | PASS — narrative-only by construction (`rewriteNarrativeStub` takes a single string); generated documents contain only validated structured fields; no amounts/UTR/beneficiary/statutes reach any LLM path. Gemini Flash-Lite remains demo-only with no key configured. |
| Full account numbers | Validation review + probes | PASS — `checkLast4` rejects 9–18 digit values; a full number in the last-4 field is refused; no full account number is stored or displayed (last-4 only, `····1234`). |
| Status transitions | Action probes | PASS — filed → acknowledged succeeded; filed → resolved refused with allowed steps listed; Ombudsman filing refused while gates unmet (see §3). |

## 3. E2E 10-step journey (all steps probed via server actions, 2026-11-29)

Probe case: HDFC Bank, ₹12,500, QR scan scam, UTR `123456789012`,
beneficiary `scammer@okhdfc`, last-4 `1234`, txn 2026-11-20 14:30, narrative
≥20 chars. Partial draft: ₹7,500, OTP phishing, amount only.

| Step | What was done | Result |
|---|---|---|
| 1. Onboarding (demo OTP) | `saveProfile` wrong OTP `000000` → rejected ("Incorrect demo OTP"); correct `123456` → accepted | PASS |
| 2. Home | Baseline `getState`: only user case 4 + profile; dashboard copy verified by source review (1930 CTA, "I've been scammed", locked Ombudsman card) | PASS (screen rendering rests on builder probes, as in prior phases) |
| 3. Triage | 5 categories from schema; valid case saved with `QR_SCAN_SCAM`; invalid category values are not accepted by the wizard's category list | PASS |
| 4. Golden Hour | Copy verified by source review: bank-first, 1930, preserve evidence, cybercrime.gov.in link, SBI/HDFC numbers only, safe fallback for other banks | PASS (copy only; no live call made) |
| 5. Intake wizard | Valid completed case saved (id 9, FR-2026-0009); amount-only partial draft saved (id 10); amount 0 / bad UTR / bad beneficiary / 9-char narrative all rejected server-side | PASS |
| 6. Evidence metadata | Valid PNG metadata saved (evidence id 2); `.exe` rejected; 11 MB PNG rejected in Phase 4 re-probe (same rules, unchanged) | PASS |
| 7. Documents | 3 documents generated (ids 7, 8, 9), deterministic from validated fields only, narrative verbatim, `generated_by_ai: false`, references `[TO BE FILLED]`, "does not guarantee recovery" wording. Empty edit rejected; real edit v1→v2 with previous version kept in history. Mark-ready blocked on bank letter until reference filled, then succeeded; talking points (no mandatory refs) marked ready at once. Gated `ombudsman_escalation` refused with all 4 gates listed | PASS |
| 8. Channels | Bank filing without reference refused; with `HDFC-CMP-88888` saved (id 5); 1930 filing without reference accepted (id 6); filed → acknowledged succeeded; filed → resolved refused with allowed steps; Ombudsman filing refused with 2 unmet gates (waiting period ends 2026-12-20); 1930-only case (id 10) still shows bank-first FAIL — a 1930/portal report never satisfies the gate | PASS |
| 9. Reminders | Bank filing auto-created follow-up due 2026-11-27 (+7d, "CaseSaathi suggests…") and RB-IOS window reminders 2026-12-20 → 2027-03-20 (+30d/+90d, labelled filing window, "not a promise of recovery"); 1930 follow-up due 2026-11-30 (+10d). Duplicate `createreminder` refused CONFLICT; same clientKey returns existing. Dismiss worked; second dismiss refused ("already dismissed"). Nothing can be marked "sent" — no scheduler, app says so | PASS |
| 10. Rights / Advisories | Copy verified by source review: labelled "general educational information, not legal advice" (EN + HI); bank-first, 1930/112/portal, RB-IOS gates in plain words, 14448 guidance-only, ₹30L + ₹3L compensation, RBI 2017 liability in general terms with "never assume yours is zero" caveat and the authorised-vs-unauthorised distinction; only two verified stats (McAfee 47%, 2023; seniors ₹4,005 cr, Home Ministry/Rajya Sabha) with sources named | PASS (copy only; rendering rests on builder probes) |

**E2E result: 10/10 steps pass.** Timeline for the probe case recorded 13
events, newest first (`case_created`, `case_completed`, `documents_generated`,
`filing_recorded`, `reminder_created`, `filing_status_changed`). Cleanup
verified: probe cases 9 and 10 deleted; final `getState` shows only the
user's case 4 and profile, with documents, evidence, filings, reminders and
timeline empty.

## 4. Domain accuracy review (S1–S15 re-check)

Every user-facing number, helpline, link and regulatory claim in the app was
checked against `REGULATORY_SOURCE_REGISTER.md` by reading the artifact
source (client + server) and the generated documents returned by the server.

| Claim in the app | Source | Verdict |
|---|---|---|
| 1930 — national cybercrime helpline, toll-free, 24×7 | S1 | ✅ Correct |
| 112 — emergency | S1 | ✅ Correct |
| cybercrime.gov.in link (portal) | S1 | ✅ Correct (`https://cybercrime.gov.in`) |
| 14448 — guidance/status only, not a filing route | S9 | ✅ Correct, stated twice (channels + rights) |
| SBI unauthorised 1800 11 1109; general 1800 1234 / 1800 2100 / 1800 11 2211 / 1800 425 3800 | S14 | ✅ Correct |
| HDFC unauthorised 1800 258 6161; general 1800 1600 / 1800 2600; complaints 1800 258 3838; disputes 1800 202 6161 / 1860 267 6161 (kept separate) | S15 | ✅ Correct |
| cms.rbi.org.in, crpc@rbi.org.in, CRPC Chandigarh (post) | S9 | ✅ Correct; shown only when eligible |
| SBI grievance portal crcf.sbi.co.in/ccf/ | S14 | ✅ Correct |
| RB-IOS 2026: four gates, 30-day wait / longer timeline, 90-day window, free filing, ₹30 lakh + ₹3 lakh compensation | S9 | ✅ Correct; window dates computed 2026-12-20 → 2027-03-20 from bank filing 2026-11-20, matching Phase 6 exactly |
| 7/3/10-day follow-ups labelled "CaseSaathi suggests checking…" / "This is a suggestion, not a deadline" | Spec §9 / S9 boundary | ✅ Correct in UI, reminders, and server messages; the word "deadline" appears only in negations and code comments |
| UPI HELP: pending/failed/merchant only, never a fraud filing channel | S5/S6/S8 | ✅ Correct, stated on the channel card and the gated note |
| RBI 2017 liability in general terms, never "you have zero liability", authorised-vs-unauthorised distinction | S11 | ✅ Correct, with explicit caveat |
| McAfee 47% (2023); seniors ₹4,005 cr (Home Ministry / Rajya Sabha) | Research report | ✅ Correct, sources named on the card; no other statistics used |
| No IT Act / BNS / BNSS section numbers anywhere | Spec §11 / F1 | ✅ Correct — grep finds none in client/server; `it_act_sections` never printed |
| No recovery / hold / refund promises | Spec §4 | ✅ Correct — documents and UI carry "does not guarantee recovery" wording |
| No NCRP ack prefixes ("329"/"229"), no 24-hour rule, no ₹11,158 cr figure, no three-submissions flow | Spec §11/§13 | ✅ Correct — none appears in the app |
| "A portal report is routed to police — it is not itself an FIR" | Spec §11 open item 4 | ⚠️ L1 — stated as flat fact; spec says phrase cautiously until portal wording is verified |
| No bank numbers other than SBI/HDFC | S14/S15 | ✅ Correct — grep over all client/server source finds only the verified numbers above |

**Domain mismatches found: 1 (L1, low).** Everything else matches the register.

## 5. UX + accessibility review

What is good:
- Calm, plain language throughout; one primary question per intake step;
  large primary buttons (`py-3`, ≈48 px); sticky primary actions on the
  wizard; friendly, specific error messages naming the field and the fix
  ("Amount lost must be more than zero", "UTR must be 1–50 letters or
  digits"); errors use `role="alert"`.
- Status is always text + colour, never colour alone (Draft / Case saved /
  Ready / Due now chips carry words; channel progress is "N / 5 channels
  filed" with a labelled bar).
- English/Hindi toggle works and is wired to the profile (`updatelanguage`);
  201 `lang === "hi"` uses across home, wizard, channels, documents,
  reminders, rights and advisories; Hindi strings are intact UTF-8
  (verified: no replacement characters in source).
- Forms use `<label htmlFor>`, `aria-label` on icon-only and row actions,
  `aria-label` on sections; 75 label/aria occurrences in `App.tsx`.
- Offline banner, sync statuses and retry are visible and plain-worded;
  demo banner states the demo limits on the first screen.

Findings (see §1): M3 (no focus indicators), M4 (pill buttons < 44 px).
No other UX defect was found by source review. Screen rendering (layout,
overflow, dark mode) rests on the builders' audit probes in Phases 3–7, as
in prior phases; this review did not re-render the UI.

## 6. Backend review (repo modules)

- `backend/auth.ts` — correct: Indian phone normalisation, crypto-random
  6-digit OTP, 10-min expiry, 60-s resend, 5/hr per number, 3/15-min per
  IP, 5 attempts, 15-min lockout, one-time use, 64-hex session tokens, OTP
  never logged/returned. Unused by the demo artifact (L6). No change needed.
- `backend/cases.ts` — correct: amount > 0, UTR/beneficiary/last-4/narrative
  rules, future-date rejection, server-validated status transitions,
  RB-IOS eligibility (4 gates, 30/90-day windows). The artifact's
  `server/src/validation.ts` mirrors these rules exactly (verified by
  re-probe). No change needed.
- `backend/documents.ts` — correct: deterministic templates, `[TO BE FILLED]`
  placeholders, no `it_act_sections`, no recovery promises, gated types run
  the RB-IOS check, edit bumps `content_version` with history, mark-ready
  requires all mandatory fields. No change needed.
- `backend/encryption.ts` — correct: AES-256-GCM, random 12-byte IV,
  16-byte tag, versioned envelope, env-only key, startup failure on
  missing/malformed key, `redact()`, refusal to truncate (F9). Blocked only
  by the column widths (M2/F9). No change needed until migration 0002 is
  applied, when `COLUMN_WIDTHS` must be updated and the smoke test re-run.
- `backend/reminders.ts` — correct: 7/3/10-day product copy, RB-IOS window
  math, duplicate `CONFLICT` within 1 hour, sent-only-after-ack, retry
  backoff 1h → 6h → 24h (max 3). The artifact's reminder engine matches it
  (verified by probe: dates, wording, CONFLICT, dismiss). No change needed.
- Cross-cutting: no secrets, keys, or OTPs in any repo file; no `NEXT_PUBLIC`
  secrets; no full account numbers stored or accepted; `audit_log` records
  action + ids only (F8g). `docs/TEST_STRATEGY.md` and `docs/DECISIONS/`
  remain outstanding (L5).

## 7. Performance / accessibility notes

- Client bundle: `client/dist` 388 KB total, single JS asset 364 KB —
  reasonable for a mid-range Android phone on a variable network. Server
  bundle 284 KB. No oversized assets found.
- Offline behaviour: drafts and evidence metadata persist locally and
  survive reload (verified in Phase 4); the reconnect path was verified at
  the action level only — a live offline→online UI cycle could not be
  exercised in the probe sandbox (sandbox browser reports offline), as
  recorded in Phase 4.
- **Not run, not claimed:** no Lighthouse scores (performance, PWA,
  accessibility, best practices, SEO), no PWA install test, no real
  service-worker cache test, no automated a11y scan (axe/Lighthouse),
  no screen-reader pass. These need a live build and a real browser; they
  are Phase 9 work, not Phase 8 claims.
- Accessibility gaps found by source review: M3 (focus indicators), M4
  (touch targets). No automated scan was run to find more.

## 8. What was fixed in this phase

Nothing was fixed by an artifact edit in this phase. No finding met the
"critical and safely fixable" bar. The two fixable medium findings (M3
focus styles, M4 pill-button touch targets) are documented above with exact
locations and are candidates for a small follow-up edit before Phase 9.

## 9. What remains open

1. M1 — owner-scoping / IDOR enforcement in the live route layer + IDOR
   test suite (Phase 9 blocker).
2. M2/F9 — migration 0002 (widen encrypted columns to TEXT) still queued
   and UNAPPLIED; `schema.sql` untouched; no encrypted value stored live;
   `COLUMN_WIDTHS` update + smoke-test re-run must accompany application.
3. M3 — visible focus indicators (fix candidate).
4. M4 — pill-button touch targets to 44 px (fix candidate).
5. L1 — soften or verify the "not itself an FIR" wording.
6. L2 — profile upsert by phone on sign-in.
7. L5 — `docs/TEST_STRATEGY.md` and `docs/DECISIONS/` still to write.
8. L6 — live auth must use `backend/auth.ts` limits; demo OTP must never ship.
9. Live dependencies still missing for any live claim: Postgres (migrations
   0001 + 0002), SMS/OTP provider, Gemini API key as a server-side secret
   (demo-only free tier; a paid tier with no-training terms is a separate
   Phase 9 decision), storage provider for signed-URL uploads/PDF export,
   scheduler/Web Push provider.
10. Lighthouse / PWA install / real service-worker / automated a11y scan /
    screen-reader pass — not run, Phase 9.

## 10. Phase 9 readiness

Phase 9 (Deployment) is a separate decision and is NOT started by this
review. Before deployment, the Phase 9 owner must: close or explicitly
accept M1–M4; apply migration 0002 with its paired code change; run the
live test suite the test strategy will define (including IDOR, log-audit,
and upload tests); run Lighthouse and the a11y scan; and re-verify S1–S15
URLs (register maintenance rule 1 — all rows were accessed 29 Nov 2026).

**Acceptance:** security audit, domain accuracy re-check, UX/accessibility
review, backend review and the 10-step E2E journey are complete; findings
are addressed or documented above; **no critical security finding is open**;
E2E passes 10/10 end to end. **Not production-ready.**
