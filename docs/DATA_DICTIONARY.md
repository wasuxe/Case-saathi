# CaseSaathi — Data Dictionary

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot  
**Phase:** Phase 2 — Database and Core Backend  
**Date:** 29 November 2026 (IST)  
**Source:** `~/workspace/casesaathi/schema.sql` (230 lines, received 2026-11-29) — 12 tables, 97 columns, 6 enums.  
**Status:** generated from the supplied SQL. NOT applied to a live database; no live Postgres exists in this environment.

## Sensitivity classifications

| Level | Meaning | Handling |
|---|---|---|
| **Restricted** | Directly identifying or financially sensitive personal data | AES-256-GCM at the app layer (FLAG F5); owner-only access; never logged, never in list responses, never in `NEXT_PUBLIC` vars |
| **Confidential** | Case financial / narrative / document content | Owner-only; redacted where the UI does not need the full value; never logged in full |
| **Internal** | System identifiers, statuses, dates, enums | Authenticated owner or staff use only; never enumerable publicly |
| **Public** | Published lookup / educational content | May be served on public, rate-limited lookup routes |
| **Internal — UNVERIFIED (F1)** | Seed values not verified on an official source | Never auto-printed in documents; shown only as "unverified — do not rely on" |

> **FLAG F9 (new in Phase 2):** AES-256-GCM envelopes (~110–200 chars) do NOT fit the SQL widths for `utr_reference` VARCHAR(50), `beneficiary_upi_id` VARCHAR(100) (112 chars measured for a 15-char value), `beneficiary_account` VARCHAR(50), or `account_last4` VARCHAR(4). A follow-up migration must widen these columns (e.g. TEXT) before encrypted values can be stored live. `backend/encryption.ts` refuses to truncate and throws `COLUMN_TOO_SMALL`.

## Summary counts

| Table | Columns | Restricted | Confidential |
|---|---:|---:|---:|
| `users` | 8 | 3 | 0 |
| `bank_accounts` | 7 | 1 | 0 |
| `bank_directory` | 7 | 0 | 0 |
| `fraud_categories` | 6 | 0 | 0 |
| `fraud_cases` | 17 | 3 | 3 |
| `evidence` | 7 | 0 | 2 |
| `generated_documents` | 9 | 0 | 1 |
| `complaint_channels` | 10 | 0 | 1 |
| `case_timeline` | 6 | 0 | 1 |
| `reminders` | 7 | 0 | 0 |
| `audit_log` | 7 | 1 | 1 |
| `scam_advisories` | 6 | 0 | 0 |
| **Total** | **97** | **8** | **9** |

## `users`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `phone_number` | VARCHAR(15) | No | — | — | Restricted | Primary identifier. E.164 +91. Never log in full outside auth flow; never expose to other users. |
| `full_name` | VARCHAR(100) | Yes | — | — | Restricted |  |
| `email` | VARCHAR(150) | Yes | — | — | Restricted | Optional contact. PII — treat as Restricted. |
| `preferred_language` | VARCHAR(10) | Yes | 'en' | — | Internal | en, hi, te, ta, etc. |
| `is_phone_verified` | BOOLEAN | Yes | FALSE | — | Internal | Set true only after a successful OTP verify. |
| `created_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |
| `updated_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `bank_accounts`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `user_id` | UUID | No | — | users (CASCADE) | Internal |  |
| `bank_name` | VARCHAR(100) | No | — | — | Internal |  |
| `account_last4` | VARCHAR(4), | Yes | — | — | Restricted | F5/F9: AES-256-GCM at app layer. Envelope does NOT fit VARCHAR(4) — follow-up migration required before live storage. |
| `upi_id` | VARCHAR(100) | Yes | — | — | Internal |  |
| `bank_fraud_helpline` | VARCHAR(20), | Yes | — | — | Internal | Cached from bank_directory; overwritten from verified lookup where available. |
| `created_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `bank_directory`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `bank_name` | VARCHAR(100) | No | — | — | Public |  |
| `fraud_helpline` | VARCHAR(20) | Yes | — | — | Public | Published bank number — Public, but only when verified (SBI/HDFC). Unverified banks get no row. |
| `customer_care` | VARCHAR(20) | Yes | — | — | Public |  |
| `dispute_portal_url` | TEXT | Yes | — | — | Public |  |
| `avg_resolution_days` | INTEGER, | Yes | — | — | Public | F4: product hint only. Never shown as a deadline. |
| `updated_at` | TIMESTAMPTZ | Yes | now() | — | Public |  |

## `fraud_categories`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `category_code` | VARCHAR(50) | No | — | — | Public | e.g. 'QR_SCAN_SCAM' |
| `display_name` | VARCHAR(150) | No | — | — | Public | "Scanned a QR code and lost money" |
| `ncrp_subcategory` | VARCHAR(150), | Yes | — | — | Internal — UNVERIFIED (F1) | F1 UNVERIFIED — NCRP form flow not verified on the portal. |
| `it_act_sections` | VARCHAR(100), | Yes | — | — | Internal — UNVERIFIED (F1) | F1 UNVERIFIED — never auto-printed in documents; show only as "unverified — do not rely on". |
| `description` | TEXT | Yes | — | — | Public |  |

## `fraud_cases`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `case_number` | VARCHAR(30) | No | — | — | Internal | Public-facing identifier (FR-YYYY-NNNN). Unique; generated by the app (F8f). |
| `user_id` | UUID | No | — | users (CASCADE) | Internal |  |
| `bank_account_id` | UUID | Yes | — | bank_accounts | Internal |  |
| `fraud_category_id` | UUID | Yes | — | fraud_categories | Internal |  |
| `amount_lost` | NUMERIC(12,2) | No | — | — | Confidential | Financial data. Decimal string in JSON. App-enforced > 0 (F8a). |
| `currency` | VARCHAR(3) | Yes | 'INR' | — | Internal |  |
| `transaction_datetime` | TIMESTAMPTZ | Yes | — | — | Internal |  |
| `utr_reference` | VARCHAR(50), | Yes | — | — | Restricted | F5/F9: AES-256-GCM at app layer. Envelope does NOT fit VARCHAR(50) — follow-up migration required. |
| `beneficiary_upi_id` | VARCHAR(100) | Yes | — | — | Restricted | F5/F9: AES-256-GCM at app layer. Envelope (112 chars for a 15-char value) does NOT fit VARCHAR(100). |
| `beneficiary_account` | VARCHAR(50) | Yes | — | — | Restricted | F5/F9: AES-256-GCM at app layer. Envelope does NOT fit VARCHAR(50). |
| `narrative_raw` | TEXT, | Yes | — | — | Confidential | User’s own words. LLM receives ONLY this field. Never send to LLM with structured fields. |
| `narrative_generated` | TEXT, | Yes | — | — | Confidential | LLM output. Must contain no invented dates/names/amounts/legal assertions. |
| `status` | case_status | Yes | 'draft' | — | Internal | Server-validated transitions only (backend/cases.ts STATUS_TRANSITIONS). |
| `reported_within_golden_hour` | BOOLEAN | Yes | FALSE | — | Internal |  |
| `created_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |
| `updated_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `evidence`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `case_id` | UUID | No | — | fraud_cases (CASCADE) | Internal |  |
| `evidence_type` | evidence_type | No | — | — | Internal |  |
| `file_url` | TEXT | No | — | — | Confidential | Private storage path only — never a public URL. Access via signed URLs (15-min expiry). |
| `file_name` | VARCHAR(255) | Yes | — | — | Confidential |  |
| `file_size_bytes` | BIGINT | Yes | — | — | Internal |  |
| `uploaded_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `generated_documents`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `case_id` | UUID | No | — | fraud_cases (CASCADE) | Internal |  |
| `document_type` | document_type | No | — | — | Internal |  |
| `content` | TEXT | No | — | — | Confidential | Final editable text. Every edit bumps content_version; history kept app-side (F8c). |
| `content_version` | INTEGER | Yes | 1 | — | Internal | Single integer on the row — NOT a history table (F8c). |
| `generated_by_ai` | BOOLEAN | Yes | TRUE | — | Internal |  |
| `pdf_url` | TEXT, | Yes | — | — | Internal | rendered PDF, if exported |
| `created_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |
| `updated_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `complaint_channels`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `case_id` | UUID | No | — | fraud_cases (CASCADE) | Internal |  |
| `channel` | channel_type | No | — | — | Internal | 'npci' = UPI HELP in-app only, never a fraud filing (F2). 'ombudsman' gated (F3). |
| `status` | channel_status | Yes | 'not_started' | — | Internal |  |
| `reference_number` | VARCHAR(100), | Yes | — | — | Confidential | User-copied from the official channel. Required for bank/ncrp/ombudsman. |
| `filed_at` | TIMESTAMPTZ | Yes | — | — | Internal |  |
| `expected_resolution_by` | TIMESTAMPTZ, | Yes | — | — | Internal | drives reminders |
| `notes` | TEXT | Yes | — | — | Internal |  |
| `created_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |
| `updated_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `case_timeline`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `case_id` | UUID | No | — | fraud_cases (CASCADE) | Internal |  |
| `event_type` | VARCHAR(50) | No | — | — | Internal | 'document_generated', 'channel_filed', 'status_changed', 'reminder_sent' |
| `event_description` | TEXT | Yes | — | — | Internal |  |
| `metadata` | JSONB, | Yes | — | — | Confidential | JSONB, event-specific non-sensitive data only. Never UTRs or beneficiary data. |
| `created_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `reminders`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `case_id` | UUID | No | — | fraud_cases (CASCADE) | Internal |  |
| `channel_id` | UUID | Yes | — | complaint_channels | Internal |  |
| `remind_at` | TIMESTAMPTZ | No | — | — | Internal | Partial index WHERE status = 'pending' (F7) supports the due-query. |
| `message` | TEXT | No | — | — | Internal | No reminder_type column (F8d) — product vs regulatory-window label lives in app code. |
| `status` | reminder_status | Yes | 'pending' | — | Internal |  |
| `created_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `audit_log`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `user_id` | UUID | Yes | — | users | Internal |  |
| `case_id` | UUID | Yes | — | fraud_cases | Internal |  |
| `action` | VARCHAR(100) | No | — | — | Internal | Action + ids only. No details column (F8g) — never copy sensitive field contents. |
| `ip_address` | INET | Yes | — | — | Restricted | INET. Retained for the legal trail; access-restricted. |
| `user_agent` | TEXT | Yes | — | — | Confidential |  |
| `created_at` | TIMESTAMPTZ | Yes | now() | — | Internal |  |

## `scam_advisories`

| Column | Type | Nullable | Default | FK | Sensitivity | Notes |
|---|---|---|---|---|---|---|
| `id` | UUID | Yes | gen_random_uuid() | — | Internal |  |
| `title` | VARCHAR(200) | No | — | — | Public |  |
| `description` | TEXT | Yes | — | — | Public |  |
| `fraud_category_id` | UUID | Yes | — | fraud_categories | Public |  |
| `source` | VARCHAR(100), | Yes | — | — | Public | e.g. I4C Advisory. Educational content, not legal advice. |
| `published_at` | TIMESTAMPTZ | Yes | now() | — | Public |  |

## Enums (6)

| Enum | Values |
|---|---|
| `case_status` | draft, golden_hour, filed, in_progress, escalated, resolved_recovered, resolved_unrecovered, closed |
| `evidence_type` | screenshot_transaction, screenshot_chat, call_recording, sms_screenshot, bank_statement, other |
| `document_type` | bank_complaint_letter, ncrp_draft, helpline_talking_points, ombudsman_escalation, npci_dispute_draft |
| `channel_type` | bank, npci, ncrp, helpline_1930, ombudsman |
| `channel_status` | not_started, filed, acknowledged, rejected, resolved |
| `reminder_status` | pending, sent, dismissed, cancelled |

## Verification

- Column count cross-checked against `docs/DATABASE_DESIGN.md` §5 field inventory: 97 columns across 12 tables — matches.
- No full bank account numbers are stored anywhere in this schema (`account_last4` only).
- `audit_log` has no details/metadata column: audit events record action + ids only, never sensitive contents (FLAG F8g).
- The SQL defines no `reminder_type`, `verification_status`, `source_url`, or `verified_on` columns (FLAGS F8d/F8e) — those labels live in app code and in `docs/SEED_MANIFEST.md`.