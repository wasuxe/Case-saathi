# CaseSaathi — API Contracts

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 1 — Architecture and Engineering Foundation
**Date:** 29 November 2026 (IST)
**Status:** Contract only. No routes are implemented, no server is running, and nothing here has been tested against a live database or a live provider.
**Schema source:** `~/workspace/casesaathi/schema.sql` (received 2026-11-29) and `prisma/schema.prisma` (generated from it, unapplied). Field names below match the SQL exactly. Where the SQL is silent, the contract says so instead of inventing a column.

---

## 0. Conventions

- **Base:** production target is Next.js App Router API routes (`/api/...`). In this environment the same contracts are implemented as artifact server actions; the shapes below are the contract either way.
- **Format:** JSON everywhere. `Content-Type: application/json`.
- **Auth:** Bearer session token (phone + OTP session, Module 01) on every route except the OTP request/verify pair and the public lookup routes marked below. Tokens are server-issued, short-lived, rotated on re-login, and never accepted from a query string.
- **IDs:** UUIDs (strings). Case public identifier is `case_number` (e.g. `FR-2026-0231`); internal `id` is never exposed in URLs where `case_number` will do.
- **Timestamps:** ISO 8601 UTC (`2026-11-29T10:00:00Z`). All stored times are `TIMESTAMPTZ`.
- **Money:** `amount_lost` is a decimal string in JSON (`"12500.00"`, INR) to avoid float rounding; `currency` defaults to `INR`.
- **Pagination:** `?page=1&per_page=20` (max 50). Responses carry `page`, `per_page`, `total`.
- **Envelope:** every response is `{ "ok": true, "data": {...} }` or `{ "ok": false, "error": { "code": "...", "message": "...", "field": "..." } }`.
- **Language:** `Accept-Language: en | hi` (default `en`). Error messages are localised; error **codes** are stable English strings and never change by locale.
- **Encryption boundary:** `utr_reference`, `beneficiary_upi_id`, `beneficiary_account`, `account_last4` are encrypted at the application layer (AES-256-GCM) before storage and decrypted only server-side for the owning authenticated user (see §9). They are **never** returned in full in list responses; detail responses return them only where the screen needs them, and the client must never log them.
- **Versioning:** routes are under `/api/v1/`. Breaking changes require a new version, never a silent shape change.

## 1. Error codes

| Code | HTTP | Meaning |
|---|---|---|
| `VALIDATION_ERROR` | 400 | A field failed validation. `field` names the field. |
| `UNAUTHORISED` | 401 | Missing, expired, or invalid session. |
| `FORBIDDEN` | 403 | Authenticated, but the resource belongs to another user (also used for IDOR attempts — same response whether the resource exists or not). |
| `NOT_FOUND` | 404 | Resource does not exist (for this user). |
| `CONFLICT` | 409 | Unique-constraint clash (e.g. duplicate `case_number` on retry, duplicate channel for a case). Retry with idempotency key. |
| `RATE_LIMITED` | 429 | Too many requests. `Retry-After` header in seconds. |
| `OTP_EXPIRED` | 410 | OTP has expired. Request a new one. |
| `OTP_INVALID` | 401 | OTP does not match (counts toward the attempt limit). |
| `GONE` | 410 | A document version or upload URL has expired. |
| `PAYLOAD_TOO_LARGE` | 413 | Evidence file exceeds the size limit. |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | Evidence file type not allowed. |
| `UPSTREAM_UNAVAILABLE` | 502 | OTP provider / LLM provider / storage is down. The app degrades (draft saved locally), it does not fake success. |
| `INTERNAL_ERROR` | 500 | Unexpected server error. No internals, stack traces, or SQL in the message. |

All error messages are friendly, plain-language, and localised. No error response may contain a UTR, beneficiary identifier, account number, OTP, token, or secret.

## 2. Authentication — phone + OTP (Module 01)

**Provider: TBD.** No SMS/OTP provider is connected. Firebase Auth or a verified Indian SMS provider is the production target (brief §5). In this environment OTP is simulated; **no OTP is sent to a real phone in the demo.** Do not present the demo OTP flow as live.

Rate limits (server-enforced, per phone number + per IP):
- OTP requests: max 5 per hour per number; max 3 per 15 minutes per IP.
- OTP verify attempts: max 5 attempts per OTP; lockout 15 minutes after 5 failures.
- OTP expiry: 10 minutes. Resend allowed only after 60 seconds, and only while the previous OTP is unexpired-or-expired (never two live OTPs for one number).
- Sessions: 7 days, sliding to 30 days max; revoked on logout and on password/number change.

### `POST /api/v1/auth/otp/request`

Request: `{ "phone_number": "+919876543210" }`
Validation: E.164 Indian mobile (`+91` + 10 digits, first digit 6–9). Invalid numbers rejected (`VALIDATION_ERROR`, field `phone_number`).
Response 200: `{ "ok": true, "data": { "otp_sent": true, "expires_in_seconds": 600, "resend_after_seconds": 60 } }`
Notes: the response never says whether the number is registered. No OTP value is ever returned.

### `POST /api/v1/auth/otp/verify`

Request: `{ "phone_number": "+919876543210", "otp": "123456" }`
Response 200: `{ "ok": true, "data": { "token": "<session token>", "user": { "id": "uuid", "phone_number": "+919876543210", "is_phone_verified": true, "preferred_language": "en" } } }`
Errors: `OTP_INVALID` (401), `OTP_EXPIRED` (410), `RATE_LIMITED` (429).
Side effect: creates the `users` row if the number is new (`is_phone_verified: true`); otherwise updates verification. No sensitive auth data is logged.

### `POST /api/v1/auth/logout`

Auth required. Revokes the session token. Response 200: `{ "ok": true, "data": { "logged_out": true } }`.

### `GET /api/v1/auth/me`

Auth required. Returns the caller's profile (same `user` shape as verify, plus `full_name`, `email`).

### `PATCH /api/v1/auth/me`

Auth required. Body: `{ "full_name": "...", "email": "...", "preferred_language": "en" | "hi" }`. `phone_number` cannot be changed here (that is a re-verification flow, not in Phase 1).

## 3. Lookup data (public, rate-limited, no auth)

### `GET /api/v1/lookup/fraud-categories`

Returns `fraud_categories` rows: `id`, `category_code`, `display_name`, `description`.
**`it_act_sections` and `ncrp_subcategory` are NOT returned by default.** They are UNVERIFIED seed values (see DATABASE_DESIGN.md FLAG F1) and must not be shown to the user as verified law. An admin-only field `it_act_sections_unverified` exists in the seed manifest only; it is never part of this response.

### `GET /api/v1/lookup/bank-directory`

Returns `bank_directory` rows: `id`, `bank_name`, `fraud_helpline`, `customer_care`, `dispute_portal_url`.
**`avg_resolution_days` is NOT returned** — it is a product-internal scheduling hint with no verified source (FLAG F4). Only SBI and HDFC rows may carry `verification_status: "verified"` with `source_url` + `verified_on`; every other bank is `"unverified"` and the client must show the safe fallback ("check your bank's official website or the back of your card") instead of a number. The SQL has no `verification_status`/`source_url` columns — provenance lives in the seed manifest (FLAG F8e) and is applied by the API layer, not the DB.

### `GET /api/v1/lookup/channels`

Returns the configurable complaint channels with, per channel: `channel` (`bank` | `npci` | `ncrp` | `helpline_1930` | `ombudsman`), `display_name`, `official_url`, `phone` (verified only, else null + fallback text), `what_to_have_ready`, `what_acknowledgement_you_get`, `eligibility_gates` (for `ombudsman` only), `source_url`, `verified_on`.
**Re-scoping (FLAG F2):** the `npci` entry is labelled "UPI HELP in the app — pending/failed/merchant issues only" and its copy states fraud must go to the bank. It is never presented as a fraud filing channel.
**Gating (FLAG F3):** the `ombudsman` entry carries `gated: true` and the four RB-IOS gates; the client renders it "locked until eligible" and never auto-suggests it.

## 4. Cases and intake wizard (Modules 02, 03, 05)

A case is created as a `draft` and moves through `case_status`: `draft` → `golden_hour` → `filed` → `in_progress` → `escalated` → `resolved_recovered` | `resolved_unrecovered` → `closed`. Status changes are server-validated transitions only; the client cannot set an arbitrary status. Every transition writes a `case_timeline` row and an `audit_log` row.

### `POST /api/v1/cases`

Auth required. Creates a draft case (Module 05, step 1). The server generates `case_number` (format `FR-YYYY-NNNN`, unique; on collision retry with a new number — FLAG F8f).
Request: `{ "fraud_category_id": "uuid", "bank_account_id": "uuid | null" }`
Response 201: the case object (see `GET` below, with `status: "draft"`).

### `GET /api/v1/cases`

Auth required, owner-scoped (list only the caller's cases). Query: `?status=draft|...&page=1&per_page=20`. Sorted `created_at` desc.
Response: `{ "ok": true, "data": { "cases": [ <case summary> ], "page": 1, "per_page": 20, "total": 3 } }`
Case summary: `id`, `case_number`, `fraud_category_id`, `amount_lost`, `currency`, `status`, `created_at`, `updated_at`, plus `channels_summary` (per-channel status counts) and `next_reminder_at` (nullable). **No UTR / beneficiary fields in list responses.**

### `GET /api/v1/cases/{case_number}`

Auth required, owner-scoped. Full case: summary fields plus `transaction_datetime`, `narrative_raw`, `narrative_generated`, `reported_within_golden_hour`, `bank_account` (id, bank_name, account_last4 — **masked, last 4 only, never a full number**), `evidence` (metadata list), `documents` (id, document_type, content_version, updated_at), `channels` (full channel rows), `timeline` (latest 20 events), `reminders` (pending first).
Sensitive fields (`utr_reference`, `beneficiary_upi_id`, `beneficiary_account`) are returned only on this detail route, only to the owner, and the client must not log or cache them. `account_last4` is stored encrypted at the app layer (FLAG F5); the API decrypts it server-side for the owner only.

### `PATCH /api/v1/cases/{case_number}` — intake wizard steps

Auth required, owner-scoped, draft-or-in-progress only (a `closed` case is read-only).
One wizard step per request; `step` names the step. Field-level validation per step:

| Step | Fields | Validation |
|---|---|---|
| `amount` | `amount_lost` | Required, decimal, **> 0** (FLAG F8a — no CHECK in the SQL, enforced here). Max 2 decimal places. `currency` must be `INR` for now. |
| `transaction` | `transaction_datetime`, `utr_reference`, `beneficiary_upi_id`, `beneficiary_account` | `transaction_datetime` must not be in the future. UTR: 1–50 chars, alphanumeric. Beneficiary UPI: valid UPI-ID shape (`name@bank`) if supplied. At least one of UTR / beneficiary identifier is required to leave this step (a case with neither cannot generate a bank letter). |
| `bank` | `bank_account_id` | Must belong to the caller. Creates a `bank_accounts` row if `bank_name` is supplied instead (see §5). |
| `narrative` | `narrative_raw` | Required, 20–5000 chars, the user's own words. **The LLM receives only this field** (see §7). |
| `status` | `status` | Server-validated transition only (see §4 intro). |

Each successful PATCH returns the updated case and writes a `case_timeline` event (`status_changed` / `intake_step_saved`) and an `audit_log` row. Drafts are saved on every step (save-and-resume). The client keeps an offline IndexedDB copy of the draft and syncs with the same PATCH calls, using `Idempotency-Key` headers; the server de-duplicates by key.
Response 200: updated case object. Errors: `VALIDATION_ERROR` with `field`.

### `DELETE /api/v1/cases/{case_number}`

Auth required, owner-scoped. Soft-deletes only if `status` is `draft` (hard delete is not offered to users; account deletion is a separate, documented procedure). Response 200. Deleting a filed case is rejected (`VALIDATION_ERROR` — "filed cases cannot be deleted; contact support for account deletion").

## 5. Bank accounts

### `GET /api/v1/bank-accounts` / `POST /api/v1/bank-accounts`

Auth required, owner-scoped. `POST` body: `{ "bank_name": "...", "account_last4": "1234", "upi_id": "...", "bank_fraud_helpline": "..." }`.
Validation: `bank_name` required; `account_last4` exactly 4 digits if supplied; **full account numbers are rejected** (`VALIDATION_ERROR`, "never store full account numbers"). `bank_fraud_helpline` is copied from the verified bank directory where available; otherwise null + fallback text.
Response: the account row (with `account_last4` only, encrypted at rest per FLAG F5).

## 6. Evidence upload (Module 05)

Uploads go through signed URLs; files never pass through the app server as raw bytes in the happy path, and no file is stored publicly.

### `POST /api/v1/cases/{case_number}/evidence/upload-url`

Auth required, owner-scoped. Request: `{ "evidence_type": "screenshot_transaction" | "screenshot_chat" | "call_recording" | "sms_screenshot" | "bank_statement" | "other", "file_name": "txn.png", "file_size_bytes": 123456, "content_type": "image/png" }`
Validation: allowed types — images `image/jpeg`, `image/png`, `image/webp`; audio `audio/mpeg`, `audio/mp4`, `audio/ogg`; documents `application/pdf`. Max size 10 MB (images/PDF), 25 MB (audio). Anything else → `UNSUPPORTED_MEDIA_TYPE` / `PAYLOAD_TOO_LARGE`.
Response 200: `{ "upload_url": "<signed PUT URL, 15-minute expiry>", "evidence_id": "uuid", "expires_in_seconds": 900 }`. The `evidence` row is created in `pending` state (the SQL has no status column — the API treats a row with an empty `file_url` as pending and fills `file_url` on confirm; see note in §6 note).
**Note (schema gap):** the SQL `evidence` table has no upload-status column. The API must not mark a row complete until the confirm call below succeeds; rows older than 1 hour without a confirm are cleaned by a background job.

### `POST /api/v1/cases/{case_number}/evidence/{evidence_id}/confirm`

Auth required. Confirms the upload landed; the server verifies the object exists, re-checks type/size, then stores the private `file_url` (storage path, never a public URL) and `file_size_bytes`. Response 200: the evidence row. Writes `case_timeline` (`evidence_uploaded`) + `audit_log`.

### `GET /api/v1/cases/{case_number}/evidence/{evidence_id}/download-url`

Auth required, owner-scoped. Returns a signed GET URL (15-minute expiry) for the private object. The URL is never stored in the DB and never shared.

### `DELETE /api/v1/cases/{case_number}/evidence/{evidence_id}`

Auth required, owner-scoped. Deletes the object and the row; writes timeline + audit rows.

## 7. Documents (Module 06)

Deterministic templates. Structured fields populate directly from the validated case record. **The LLM receives ONLY `narrative_raw`** — never amounts, UTRs, beneficiary data, statutory mappings, or other case fields.

### `POST /api/v1/cases/{case_number}/documents/generate`

Auth required, owner-scoped. Request: `{ "document_types": ["bank_complaint_letter", "ncrp_draft", "helpline_talking_points"] }` (any subset of the three standard types).
- `ombudsman_escalation` and `npci_dispute_draft` are **rejected here unless the RB-IOS gates pass** (FLAG F3): request them via §7's gated route instead; a direct request while ineligible returns `FORBIDDEN` with code `GATED_CHANNEL` and the list of unmet gates.
- Pipeline: load template → retrieve validated case data → rewrite `narrative_raw` via server-side LLM → insert into template → validate required placeholders → highlight missing info → persist.
- `narrative_generated` is stored on the case; each document row starts at `content_version: 1`, `generated_by_ai: true`.
Response 201: the generated documents (id, document_type, content, content_version, missing_fields[]).
**Placeholders:** acknowledgement/reference numbers and statutory sections stay blank unless the user supplied them or a verified source supports them. **`it_act_sections` is never inserted** (FLAG F1). No document may promise recovery, a hold, or a refund.

### `GET /api/v1/cases/{case_number}/documents`

Auth required, owner-scoped. Lists documents with `content_version` and `updated_at`. No full content in the list — fetch per document.

### `GET /api/v1/cases/{case_number}/documents/{document_id}`

Auth required, owner-scoped. Returns the full content.

### `PATCH /api/v1/cases/{case_number}/documents/{document_id}`

Auth required, owner-scoped. Body: `{ "content": "<edited text>" }`. **Every saved edit increments `content_version` by 1.** The previous content is preserved in document history (see note). Response 200: the document with the new version.
**Note (schema gap, FLAG F8c):** the SQL has no version-history table — `content_version` is a single integer on the row. The API keeps history by writing the pre-edit content to a history record before overwriting (history store is an app-layer obligation until the schema owner adds a history table). A document with missing mandatory fields cannot be marked ready for filing (`VALIDATION_ERROR`, field `ready_for_filing`).

### `POST /api/v1/cases/{case_number}/documents/{document_id}/mark-ready`

Auth required. Marks the document ready for filing only if all mandatory placeholders are filled. Response 200. Incomplete → `VALIDATION_ERROR`.

### `POST /api/v1/cases/{case_number}/documents/generate-gated`

Auth required, owner-scoped. For `ombudsman_escalation` and `npci_dispute_draft` only. The server runs the RB-IOS eligibility checklist (covered entity? bank-first with proof? 30-day/longer timeline elapsed or unsatisfactory reply? within 90 days? within limitation?) and returns either the generated draft or `FORBIDDEN` (`GATED_CHANNEL`) with `unmet_gates[]`. The `npci_dispute_draft` is the UPI HELP in-app draft (pending/failed/merchant only) — it is not a fraud filing (FLAG F2).

## 8. Complaint channels and filing (Module 07)

No automated form submission, no browser scraping, no unofficial government API integrations. The user completes the complaint on the official channel; the app only records what the user reports.

### `GET /api/v1/cases/{case_number}/channels`

Auth required, owner-scoped. Lists the case's `complaint_channels` rows (one per channel, unique per `case_id` + `channel`), with per-channel instructions, official URL/phone, `status`, `reference_number`, `filed_at`, `expected_resolution_by`, and for `ombudsman`: `gated: true`, `eligibility` (the four gates with pass/fail/unknown and computed dates).

### `POST /api/v1/cases/{case_number}/channels/{channel}/filed`

Auth required, owner-scoped. Records that the user filed on that channel. Body: `{ "reference_number": "...", "filed_at": "2026-11-29T10:00:00Z", "notes": "..." }`.
- `reference_number` is required for `bank`, `ncrp`, `ombudsman` (the user copies it from the official channel); optional for `helpline_1930` (call log reference if given).
- For `ombudsman`, the server re-checks the gates before accepting; if ineligible → `FORBIDDEN` (`GATED_CHANNEL`).
- For `npci`, the server accepts the filing only as a UPI HELP in-app record (pending/failed/merchant); the response copy reminds the user fraud goes to the bank (FLAG F2).
- Sets `status: "filed"`, writes `case_timeline` (`channel_filed`) + `audit_log`, and creates the default follow-up reminder for that channel (see §10).
Response 200: the channel row.

### `PATCH /api/v1/cases/{case_number}/channels/{channel}`

Auth required, owner-scoped. Body: `{ "status": "acknowledged" | "rejected" | "resolved", "reference_number": "...", "notes": "..." }`. Status transitions are server-validated (`not_started` → `filed` → `acknowledged` → `resolved`; `rejected` from `filed`/`acknowledged`). Writes timeline + audit rows.

## 9. Timeline, dashboard (Module 08)

### `GET /api/v1/cases/{case_number}/timeline`

Auth required, owner-scoped. `?page=1&per_page=20`. Returns `case_timeline` rows (newest first): `id`, `event_type`, `event_description`, `created_at`, and `metadata` (JSONB — event-specific, non-sensitive data only; never UTRs or beneficiary data).

### `GET /api/v1/dashboard`

Auth required. Returns the home dashboard: the caller's cases (summary shape, §4), counts by status, the next pending reminder per case, and the next Golden Hour action for any `draft` case. This is the Module 02 home screen's data source.

## 10. Reminders (Module 07/09)

Reminders are **configurable user follow-up recommendations**. The 7/3/10-day defaults are product recommendations, never regulatory deadlines. Only the RB-IOS 30/90-day window derives from a verified regulatory timeline and is labelled as the admissibility window.

### Reminder types (app-layer labelling — the SQL has no `reminder_type` column, FLAG F8d)

| Type | Default | Label in the app |
|---|---|---|
| `product_follow_up` — bank complaint | 7 days after filing | "CaseSaathi suggests checking with your bank" |
| `product_follow_up` — UPI / UPI HELP | 3 days after filing | "CaseSaathi suggests checking the status in your UPI app" |
| `product_follow_up` — cybercrime status review | 10 days after filing | "CaseSaathi suggests reviewing your cybercrime complaint status" |
| `regulatory_window` — RB-IOS eligibility opens | bank complaint date + 30 days (or the longer timeline, if known) | "RBI Ombudsman admissibility window opens — check the four gates" |
| `regulatory_window` — RB-IOS window closes | 90 days after the timeline expires / last communication | "RBI Ombudsman window closes on this date — file before then if eligible" |

`expected_resolution_by` on a channel drives its product follow-up reminder; `bank_directory.avg_resolution_days` is **not** used as a deadline (FLAG F4).

### `GET /api/v1/cases/{case_number}/reminders`

Auth required, owner-scoped. Lists reminders with `remind_at`, `message`, `status`, and the app-layer `reminder_type` label.

### `POST /api/v1/cases/{case_number}/reminders`

Auth required, owner-scoped. Body: `{ "channel_id": "uuid | null", "remind_at": "...", "message": "..." }`. The server de-duplicates: an identical pending reminder (same case + channel + `remind_at` within 1 hour) is rejected with `CONFLICT` (FLAG F8b — no unique key in the SQL; de-duplication is an app obligation).

### `PATCH /api/v1/reminders/{reminder_id}`

Auth required, owner-scoped. Body: `{ "status": "dismissed" | "cancelled" }`. `sent` is set only by the scheduler, never by the client.

### Scheduler (server-side, not a client route)

Daily job: fetch due pending reminders → validate the case still exists and is not closed → check current reminder status → send the notification → mark `sent` **only after provider acknowledgement** → record failures → retry with controlled backoff (1h, 6h, 24h; max 3 retries) → prevent duplicate delivery (idempotency key per reminder; the partial index on `remind_at WHERE status = 'pending'` supports the due-query — FLAG F7, create it in raw migration SQL). User notification preferences are respected; a dismissed/cancelled reminder is never sent.

## 11. Know Your Rights and Scam Advisories (Module 09)

### `GET /api/v1/advisories`

Public, rate-limited. Lists `scam_advisories`: `id`, `title`, `description`, `fraud_category_id`, `source`, `published_at`. Content is educational information, not legal advice (labelled as such on every response and screen).

### `GET /api/v1/rights`

Public, rate-limited. Returns the Know Your Rights content blocks, each with `source_url` + `verified_on`, covering: reporting guidance, safe evidence preservation, UPI safety, bank grievance information, RB-IOS explainer (coverage list, four gates, free filing, compensation limits as verified in S9), and the RBI 2017 liability position **in general terms only** (never "you have zero liability" — that depends on the facts and the bank's determination; the circular concerns unauthorised transactions, not authorised payments the victim was tricked into making). No IT Act / BNS / BNSS section numbers appear anywhere (FLAG F1).

## 12. What is NOT allowed

These are contract-level prohibitions. A route that would do any of these must not exist:

- No automated form submission to any government or bank portal.
- No browser scraping of any official site.
- No unofficial government API integration (no official API was found in Phase 0).
- No endpoint that files a complaint on the user's behalf.
- No endpoint that returns another user's cases, documents, or evidence (IDOR is tested — see §13).
- No endpoint that accepts or returns a full bank account number.
- No endpoint that logs, echoes, or stores an OTP, UTR, beneficiary identifier, or secret.
- No `GET` route that changes state. No state change without authentication (except the two OTP routes).
- No public route that enumerates users or cases.

## 13. Testing hooks (contract-level)

Every route above must be covered by the test strategy in `docs/TEST_STRATEGY.md` (to be written in Phase 2): unit tests for validation/encryption/template rendering/reminder calculation/status transitions; integration tests for auth, case creation, evidence metadata, document generation, channel updates, reminder processing; E2E for the 10-step journey (onboarding → triage → Golden Hour → intake → evidence → drafts → edit → acknowledgement → dashboard → reminder); security tests for cross-user access, IDOR, encryption, sensitive logging, upload validation, auth abuse, and secret exposure. **No route is accepted on the basis of compilation alone.**

---

## Appendix A — Resource shapes (summary)

- `User`: `{ id, phone_number, full_name, email, preferred_language, is_phone_verified, created_at, updated_at }`
- `BankAccount`: `{ id, user_id, bank_name, account_last4, upi_id, bank_fraud_helpline, created_at }`
- `FraudCase`: `{ id, case_number, user_id, bank_account_id, fraud_category_id, amount_lost, currency, transaction_datetime, status, reported_within_golden_hour, created_at, updated_at }` (+ detail-only: `utr_reference`, `beneficiary_upi_id`, `beneficiary_account`, `narrative_raw`, `narrative_generated`)
- `Evidence`: `{ id, case_id, evidence_type, file_url, file_name, file_size_bytes, uploaded_at }`
- `GeneratedDocument`: `{ id, case_id, document_type, content, content_version, generated_by_ai, pdf_url, created_at, updated_at }`
- `ComplaintChannel`: `{ id, case_id, channel, status, reference_number, filed_at, expected_resolution_by, notes, created_at, updated_at }`
- `CaseTimeline`: `{ id, case_id, event_type, event_description, metadata, created_at }`
- `Reminder`: `{ id, case_id, channel_id, remind_at, message, status, created_at }` (+ app-layer `reminder_type` label)
- `AuditLog`: server-only, never exposed via API. `{ id, user_id, case_id, action, ip_address, user_agent, created_at }`
- `ScamAdvisory`: `{ id, title, description, fraud_category_id, source, published_at }`

## Appendix B — Open contract items

1. OTP provider selection (Firebase Auth vs a verified Indian SMS provider) — blocks live auth.
2. LLM provider selection (Claude vs OpenAI) — blocks live narrative rewriting.
3. Storage provider selection (Firebase Storage vs AWS S3) — blocks live signed URLs.
4. Scheduler/host selection (Vercel Cron vs equivalent) — blocks live reminders and Web Push.
5. Hindi translations of all user-facing strings — must be reviewed by a Hindi reader before release.
6. The partial index (FLAG F7) and the version-history gap (FLAG F8c) need a schema-owner decision before Phase 2 migration.
