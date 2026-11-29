# CaseSaathi — Database Design

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 1 — Architecture and Engineering Foundation
**Date:** 29 November 2026 (IST)
**Schema source:** `~/workspace/casesaathi/schema.sql` — received 2026-11-29, 230 lines, 11,737 bytes.
**Prisma schema:** `~/workspace/casesaathi/prisma/schema.prisma` — generated from the SQL, **unapplied, untested against a live PostgreSQL database** (no live DB exists in this repo).

---

## STATUS: VERIFIED-WITH-FLAGS

The schema was received and verified against the Phase 0 expected tables (see §1). All 12 expected tables are present; no table is missing and none is extra. The verification checklist (§5) is complete.

**"Verified" here means: the SQL was read in full and mapped 1:1 to Prisma. It does NOT mean the schema was applied to a live database, migrated, or load-tested.** No `prisma migrate`, `prisma db push`, or live-DB check has been run. Do not describe the database as deployed, live, or production-ready.

The flags in §2 are binding. They are not footnotes — any implementation that ignores them fails review.

---

## ⚠️ CRITICAL FLAGS — READ BEFORE ANY IMPLEMENTATION

### FLAG F1 — UNVERIFIED STATUTORY SECTIONS IN SEED DATA

`fraud_categories.it_act_sections` seed values are **UNVERIFIED**:

| category_code | it_act_sections (in the SQL seed) |
|---|---|
| `QR_SCAN_SCAM` | `66C, 66D` |
| `FAKE_COLLECT_REQUEST` | `66C, 66D` |
| `OTP_PIN_PHISHING` | `66C, 66D, 419` |
| `UNAUTHORIZED_TXN` | `66C, 420` |
| `INVESTMENT_JOB_SCAM` | `420, 66D` |

Phase 0 research (report §5.1) did **NOT** verify IT Act sections 66/66C/66D or BNS/IPC sections (including 419/420) on an official source (meity.gov.in or any official page). The column exists because the SQL defines it; its **values are unverified**.

Rules:
- The app must **NOT** auto-print `it_act_sections` in generated documents.
- It must be shown in the app only as **"unverified — do not rely on"** until verified against an official source.
- The same applies to `fraud_categories.ncrp_subcategory` values (`UPI Related Frauds`, `Online Financial Fraud`, `Other Cyber Crime`): the NCRP form flow was not verified on the portal in Phase 0 (report §7.2), so the sub-category mapping is unverified too.
- The lookup API (`GET /api/v1/lookup/fraud-categories`) does **not** return either field by default (see `API_CONTRACTS.md` §3).

### FLAG F2 — 'npci' IS NOT A FRAUD FILING CHANNEL

`complaint_channels.channel_type` includes `'npci'`. Per Phase 0 (NPCI UPI Consolidated Circular v1.0 §§31–33; S5/S6/S8):

- NPCI redirects fraud complaints to the member bank and "does not provide direct user support".
- UPI HELP in the app handles **pending/failed transactions and merchant service issues only**; for a fraudulent transaction it directs the user to their bank, and for a successful person-to-person transaction no complaint can be raised in UPI HELP at all.

**Re-scope:** in app code, the `'npci'` enum value means **UPI HELP in-app (pending/failed/merchant only)**. It must never be presented as a place to file a fraud complaint, and the app must never present a "three submissions" flow. The Prisma schema preserves the enum value exactly as the SQL defines it (no rename) — the re-scoping is an application-layer rule, documented here and in `API_CONTRACTS.md` §3/§8.

### FLAG F3 — OMBUDSMAN IS GATED; npci_dispute_draft IS GATED

- `complaint_channels` value `'ombudsman'` and `generated_documents` document types `'ombudsman_escalation'` and `'npci_dispute_draft'` are **GATED**.
- Gate = RB-IOS 2026 eligibility checklist (RBI FAQ Q16/Q17, S9):
  1. Covered entity only (banks per FAQ Q13, certain NBFCs, non-bank PPI issuers, Credit Information Companies — **not all regulated entities**).
  2. Bank-first with proof (bank complaint / acknowledgement number and date — FAQ Q18).
  3. 30 days without a reply (or the longer RBI/NPCI/Card Network timeline, whichever is higher) **or** an unsatisfactory reply.
  4. File within 90 days after that timeline expires or the last communication, whichever is later; complaint to the entity within the Limitation Act, 1963 period.
- Never auto-suggest or auto-unlock them. A 1930 / portal report alone does **not** satisfy the bank-first gate.
- `'npci_dispute_draft'` is the UPI HELP in-app draft (pending/failed/merchant only) — it is not a fraud filing (FLAG F2).

### FLAG F4 — bank_directory.avg_resolution_days HAS NO VERIFIED SOURCE

Product field only, for reminder scheduling. Never present it as a regulatory deadline or a bank commitment. The lookup API does not return it.

### FLAG F5 — SENSITIVE FIELDS: APPLICATION-LAYER ENCRYPTION REQUIRED

`fraud_cases.utr_reference`, `beneficiary_upi_id`, `beneficiary_account`, and `bank_accounts.account_last4` **MUST** be encrypted at the application layer with **AES-256-GCM** (versioned encryption metadata; keys in server-side environment only) before storage, and decrypted only server-side for the owning authenticated user.

- The SQL stores them as plain `VARCHAR` — the database does **not** encrypt them. Encryption is an app-layer obligation, not a column type.
- Never log these values. Never expose them in API responses except to the owning authenticated user, redacted where the UI does not need the full value.
- Never place secrets in `NEXT_PUBLIC` variables.
- Full bank account numbers are never stored (`account_last4` only — the SQL complies; the app must reject full numbers at validation).

### FLAG F6 — NO updated_at MAINTENANCE IN THE SQL

The SQL header claims "All tables have created_at / updated_at" — **this is false**:

| Table | Timestamps actually defined |
|---|---|
| `users` | `created_at`, `updated_at` |
| `bank_accounts` | `created_at` only |
| `bank_directory` | `updated_at` only |
| `fraud_categories` | **none** |
| `fraud_cases` | `created_at`, `updated_at` |
| `evidence` | `uploaded_at` only |
| `generated_documents` | `created_at`, `updated_at` |
| `complaint_channels` | `created_at`, `updated_at` |
| `case_timeline` | `created_at` only |
| `reminders` | `created_at` only |
| `audit_log` | `created_at` only |
| `scam_advisories` | `published_at` only |

And **no `updated_at` trigger exists anywhere in the SQL**. App code must set `updated_at` on update, or a migration must add triggers. Do not assume `updated_at` is current. The Prisma schema deliberately does **not** use `@updatedAt` (that would silently change behaviour); it keeps `@default(now())` and flags the gap.

### FLAG F7 — PRISMA CANNOT EXPRESS THE PARTIAL INDEX

`idx_reminders_remind_at ON reminders(remind_at) WHERE status = 'pending'` is a partial index. Prisma has no partial-index syntax. The migration must create it with raw SQL including the `WHERE` clause, and the migration diff must be checked against the original SQL.

### FLAG F8 — GAPS THE APP MUST ENFORCE (NOT IN THE SQL)

These are gaps in the supplied SQL, not redesigns. The app must enforce them; the schema owner should be asked to resolve them in a future schema revision. Do **not** silently redesign the SQL.

- **F8a — No CHECK on `fraud_cases.amount_lost > 0`.** Enforce in API validation (`PATCH /api/v1/cases/{case_number}`, step `amount`).
- **F8b — No duplicate-prevention on `reminders`.** No unique key on `(case_id, channel_id, remind_at)`. The reminder job must be idempotent and de-duplicate before insert; mark `sent` only after provider acknowledgement.
- **F8c — No version history for documents.** `generated_documents.content_version` is a single integer on the row; editing overwrites `content`. The brief requires versioned document history. The API must keep history itself (pre-edit content written to a history record before overwriting) until the schema owner adds a history table.
- **F8d — No `reminder_type` column.** The 7/3/10-day product follow-ups vs the RB-IOS regulatory window cannot be distinguished in the DB. Labelling lives in app code/UI.
- **F8e — No provenance columns on lookups.** `bank_directory` and `fraud_categories` have no `source_url` / `verified_on` / `verification_status` columns, although the Phase 0 seed rule requires provenance. Provenance lives in the seed manifest file alongside the seed script, not in the DB.
- **F8f — No `case_number` generation mechanism.** The app must generate `case_number` (`FR-YYYY-NNNN`) and handle unique collisions on insert.
- **F8g — `audit_log` has no details/metadata column.** Audit events record action + ids only, never sensitive field contents (which is also the security rule — the gap is that event context must stay minimal).

### FLAG F9 — ENCRYPTED VALUES DO NOT FIT THE SQL COLUMNS (new in Phase 2)

AES-256-GCM envelopes (JSON: version, IV, ciphertext, auth tag) are ~110–200 characters even for a short value. **They do not fit any of the four encrypted columns:**

| Field | Column | Measured envelope |
|---|---|---|
| `fraud_cases.utr_reference` | VARCHAR(50) | ~110 chars |
| `fraud_cases.beneficiary_upi_id` | VARCHAR(100) | **112 chars for a 15-char UPI ID** (measured in the Phase 2 smoke test) |
| `fraud_cases.beneficiary_account` | VARCHAR(50) | too long |
| `bank_accounts.account_last4` | VARCHAR(4) | far too long |

`backend/encryption.ts` `encryptField()` throws `COLUMN_TOO_SMALL` rather than truncating. A follow-up migration must widen these columns (e.g. TEXT) or move ciphertext to a companion store **before any encrypted value can be stored live**. Do not "fix" this by shortening the IV/tag. This is the highest-priority open item from Phase 2.

**Decision (2026-11-29, schema owner — user chose option A): widen to TEXT.** Follow-up migration `prisma/migrations/0002_widen_encrypted_columns/migration.sql` is drafted and QUEUED — status UNAPPLIED, because no live PostgreSQL exists in this environment. It widens all four columns to TEXT and does NOT edit `schema.sql`; `0001_init` stays a verbatim copy of the supplied SQL. Paired change required when the migration is applied: update `backend/encryption.ts` `COLUMN_WIDTHS` (currently 50/100/50/4) to reflect TEXT and re-run the Phase 2 smoke test, which must then show `fitsColumn() == true` for all four fields. Prisma needs no change (String has no length). Apply the migration only against a live database, never here.

---

## 1. Verification against the Phase 0 expected tables

**Result: 12 / 12 expected tables present. 0 missing. 0 extra.**

| # | Expected table (brief) | In schema.sql | Columns |
|---|---|---|---|
| 1 | `users` | ✅ | 8 |
| 2 | `bank_accounts` | ✅ | 7 |
| 3 | `bank_directory` | ✅ | 7 |
| 4 | `fraud_categories` | ✅ | 6 |
| 5 | `fraud_cases` | ✅ | 16 |
| 6 | `evidence` | ✅ | 7 |
| 7 | `generated_documents` | ✅ | 9 |
| 8 | `complaint_channels` | ✅ | 11 |
| 9 | `case_timeline` | ✅ | 6 |
| 10 | `reminders` | ✅ | 7 |
| 11 | `audit_log` | ✅ | 7 |
| 12 | `scam_advisories` | ✅ | 6 |
| | **Total** | | **97 columns** |

No table in the SQL falls outside the brief's list.

## 2. Enums (6)

| Enum (SQL type) | Values |
|---|---|
| `case_status` | `draft`, `golden_hour`, `filed`, `in_progress`, `escalated`, `resolved_recovered`, `resolved_unrecovered`, `closed` |
| `evidence_type` | `screenshot_transaction`, `screenshot_chat`, `call_recording`, `sms_screenshot`, `bank_statement`, `other` |
| `document_type` | `bank_complaint_letter`, `ncrp_draft`, `helpline_talking_points`, `ombudsman_escalation`, `npci_dispute_draft` |
| `channel_type` | `bank`, `npci`, `ncrp`, `helpline_1930`, `ombudsman` |
| `channel_status` | `not_started`, `filed`, `acknowledged`, `rejected`, `resolved` |
| `reminder_status` | `pending`, `sent`, `dismissed`, `cancelled` |

Note: `resolved_recovered` and `resolved_unrecovered` are distinct enum values and must stay distinct in the UI (see `DESIGN_TOKENS.md` §1.3) — never merge them into one "resolved" label.

## 3. Indexes (8)

| Index | Table / columns | Note |
|---|---|---|
| `idx_fraud_cases_user_id` | `fraud_cases(user_id)` | |
| `idx_fraud_cases_status` | `fraud_cases(status)` | |
| `idx_evidence_case_id` | `evidence(case_id)` | |
| `idx_documents_case_id` | `generated_documents(case_id)` | |
| `idx_complaint_channels_case_id` | `complaint_channels(case_id)` | |
| `idx_timeline_case_id` | `case_timeline(case_id)` | |
| `idx_reminders_remind_at` | `reminders(remind_at)` **WHERE `status = 'pending'`** | Partial — see FLAG F7 |
| `idx_audit_log_case_id` | `audit_log(case_id)` | |

## 4. Foreign keys (13) and unique constraints (5)

**Foreign keys** (all `REFERENCES <table>(id)`):
1. `bank_accounts.user_id` → `users`, `ON DELETE CASCADE`
2. `fraud_cases.user_id` → `users`, `ON DELETE CASCADE`
3. `fraud_cases.bank_account_id` → `bank_accounts` (no action)
4. `fraud_cases.fraud_category_id` → `fraud_categories` (no action)
5. `evidence.case_id` → `fraud_cases`, `ON DELETE CASCADE`
6. `generated_documents.case_id` → `fraud_cases`, `ON DELETE CASCADE`
7. `complaint_channels.case_id` → `fraud_cases`, `ON DELETE CASCADE`
8. `case_timeline.case_id` → `fraud_cases`, `ON DELETE CASCADE`
9. `reminders.case_id` → `fraud_cases`, `ON DELETE CASCADE`
10. `reminders.channel_id` → `complaint_channels` (no action)
11. `audit_log.user_id` → `users` (no action)
12. `audit_log.case_id` → `fraud_cases` (no action)
13. `scam_advisories.fraud_category_id` → `fraud_categories` (no action)

**Unique constraints (5):** `users.phone_number`; `bank_directory.bank_name`; `fraud_categories.category_code`; `fraud_cases.case_number`; `complaint_channels UNIQUE (case_id, channel)`.

**Other counts (verified by grep):** 36 `DEFAULT` occurrences; 24 `NOT NULL` occurrences; 19 `TIMESTAMPTZ` columns; 1 `NUMERIC(12,2)` (`fraud_cases.amount_lost`); 1 `JSONB` (`case_timeline.metadata`); 1 `INET` (`audit_log.ip_address`); 1 `BIGINT` (`evidence.file_size_bytes`).

**Extensions:** `CREATE EXTENSION IF NOT EXISTS "pgcrypto"` (for `gen_random_uuid()`).

## 5. Full field inventory

### `users`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `phone_number` | VARCHAR(15) UNIQUE | No | — |
| `full_name` | VARCHAR(100) | Yes | — |
| `email` | VARCHAR(150) | Yes | — |
| `preferred_language` | VARCHAR(10) | Yes | `'en'` |
| `is_phone_verified` | BOOLEAN | Yes | `FALSE` |
| `created_at` | TIMESTAMPTZ | Yes | `now()` |
| `updated_at` | TIMESTAMPTZ | Yes | `now()` |

Note: `email` is not unique in the SQL. `phone_number` VARCHAR(15) fits `+91` + 10 digits (13 chars).

### `bank_accounts`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `user_id` | UUID FK → `users`, CASCADE | No | — |
| `bank_name` | VARCHAR(100) | No | — |
| `account_last4` | VARCHAR(4) | Yes | — |
| `upi_id` | VARCHAR(100) | Yes | — |
| `bank_fraud_helpline` | VARCHAR(20) | Yes | — |
| `created_at` | TIMESTAMPTZ | Yes | `now()` |

### `bank_directory`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `bank_name` | VARCHAR(100) UNIQUE | No | — |
| `fraud_helpline` | VARCHAR(20) | Yes | — |
| `customer_care` | VARCHAR(20) | Yes | — |
| `dispute_portal_url` | TEXT | Yes | — |
| `avg_resolution_days` | INTEGER | Yes | — |
| `updated_at` | TIMESTAMPTZ | Yes | `now()` |

### `fraud_categories`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `category_code` | VARCHAR(50) UNIQUE | No | — |
| `display_name` | VARCHAR(150) | No | — |
| `ncrp_subcategory` | VARCHAR(150) | Yes | — |
| `it_act_sections` | VARCHAR(100) | Yes | — |
| `description` | TEXT | Yes | — |

### `fraud_cases`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `case_number` | VARCHAR(30) UNIQUE | No | — |
| `user_id` | UUID FK → `users`, CASCADE | No | — |
| `bank_account_id` | UUID FK → `bank_accounts` | Yes | — |
| `fraud_category_id` | UUID FK → `fraud_categories` | Yes | — |
| `amount_lost` | NUMERIC(12,2) | No | — |
| `currency` | VARCHAR(3) | Yes | `'INR'` |
| `transaction_datetime` | TIMESTAMPTZ | Yes | — |
| `utr_reference` | VARCHAR(50) | Yes | — |
| `beneficiary_upi_id` | VARCHAR(100) | Yes | — |
| `beneficiary_account` | VARCHAR(50) | Yes | — |
| `narrative_raw` | TEXT | Yes | — |
| `narrative_generated` | TEXT | Yes | — |
| `status` | `case_status` | Yes | `'draft'` |
| `reported_within_golden_hour` | BOOLEAN | Yes | `FALSE` |
| `created_at` | TIMESTAMPTZ | Yes | `now()` |
| `updated_at` | TIMESTAMPTZ | Yes | `now()` |

### `evidence`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `case_id` | UUID FK → `fraud_cases`, CASCADE | No | — |
| `evidence_type` | `evidence_type` | No | — |
| `file_url` | TEXT | No | — |
| `file_name` | VARCHAR(255) | Yes | — |
| `file_size_bytes` | BIGINT | Yes | — |
| `uploaded_at` | TIMESTAMPTZ | Yes | `now()` |

### `generated_documents`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `case_id` | UUID FK → `fraud_cases`, CASCADE | No | — |
| `document_type` | `document_type` | No | — |
| `content` | TEXT | No | — |
| `content_version` | INTEGER | Yes | `1` |
| `generated_by_ai` | BOOLEAN | Yes | `TRUE` |
| `pdf_url` | TEXT | Yes | — |
| `created_at` | TIMESTAMPTZ | Yes | `now()` |
| `updated_at` | TIMESTAMPTZ | Yes | `now()` |

### `complaint_channels`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `case_id` | UUID FK → `fraud_cases`, CASCADE | No | — |
| `channel` | `channel_type` | No | — |
| `status` | `channel_status` | Yes | `'not_started'` |
| `reference_number` | VARCHAR(100) | Yes | — |
| `filed_at` | TIMESTAMPTZ | Yes | — |
| `expected_resolution_by` | TIMESTAMPTZ | Yes | — |
| `notes` | TEXT | Yes | — |
| `created_at` | TIMESTAMPTZ | Yes | `now()` |
| `updated_at` | TIMESTAMPTZ | Yes | `now()` |
| *(table constraint)* | `UNIQUE (case_id, channel)` | | |

### `case_timeline`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `case_id` | UUID FK → `fraud_cases`, CASCADE | No | — |
| `event_type` | VARCHAR(50) | No | — |
| `event_description` | TEXT | Yes | — |
| `metadata` | JSONB | Yes | — |
| `created_at` | TIMESTAMPTZ | Yes | `now()` |

### `reminders`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `case_id` | UUID FK → `fraud_cases`, CASCADE | No | — |
| `channel_id` | UUID FK → `complaint_channels` | Yes | — |
| `remind_at` | TIMESTAMPTZ | No | — |
| `message` | TEXT | No | — |
| `status` | `reminder_status` | Yes | `'pending'` |
| `created_at` | TIMESTAMPTZ | Yes | `now()` |

### `audit_log`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `user_id` | UUID FK → `users` | Yes | — |
| `case_id` | UUID FK → `fraud_cases` | Yes | — |
| `action` | VARCHAR(100) | No | — |
| `ip_address` | INET | Yes | — |
| `user_agent` | TEXT | Yes | — |
| `created_at` | TIMESTAMPTZ | Yes | `now()` |

### `scam_advisories`
| Field | Type | Nullable | Default |
|---|---|---|---|
| `id` | UUID PK | No | `gen_random_uuid()` |
| `title` | VARCHAR(200) | No | — |
| `description` | TEXT | Yes | — |
| `fraud_category_id` | UUID FK → `fraud_categories` | Yes | — |
| `source` | VARCHAR(100) | Yes | — |
| `published_at` | TIMESTAMPTZ | Yes | `now()` |

## 6. Seed data in the SQL (fraud_categories only)

The SQL inserts 5 `fraud_categories` rows:

| category_code | display_name | ncrp_subcategory | it_act_sections | description |
|---|---|---|---|---|
| `QR_SCAN_SCAM` | Scanned a QR code and lost money | UPI Related Frauds | 66C, 66D | Victim scanned a QR code believing it would receive money, but it authorized a payment instead. |
| `FAKE_COLLECT_REQUEST` | Got a fake collect request | UPI Related Frauds | 66C, 66D | Victim approved a UPI collect request disguised as a refund or incoming payment. |
| `OTP_PIN_PHISHING` | Received a call/SMS asking for OTP/PIN | Online Financial Fraud | 66C, 66D, 419 | Victim was socially engineered into revealing OTP/PIN over call or SMS. |
| `UNAUTHORIZED_TXN` | Unauthorized transaction I never made | Online Financial Fraud | 66C, 420 | Transaction occurred without victim's knowledge or consent. |
| `INVESTMENT_JOB_SCAM` | Investment/job/lottery scam | Other Cyber Crime | 420, 66D | Victim was lured through a fake investment, job, or lottery scheme. |

**`it_act_sections` and `ncrp_subcategory` in these rows are UNVERIFIED (FLAG F1).** The seed may be loaded for the category code / display name / description, but the two flagged columns must be treated as unverified data, never auto-printed in documents, and shown only with an "unverified — do not rely on" label.

**`bank_directory` has NO seed rows in the SQL.** Seeding is still governed by the Phase 0 rule: only SBI and HDFC are verified (S14, S15); all other banks are unverified; a seed record must carry `source_url` + `verified_on` in the seed manifest (the SQL has no columns for them — FLAG F8e); the seed script must refuse to insert a number without provenance.

## 7. Prisma mapping

`prisma/schema.prisma` is generated from this SQL with these mappings (see its header for the full list):

- PostgreSQL provider; UUIDs via `dbgenerated("gen_random_uuid()")` + `@db.Uuid` (requires `pgcrypto`, which the SQL enables).
- `TIMESTAMPTZ` → `DateTime @db.Timestamptz`; `NUMERIC(12,2)` → `Decimal @db.Decimal(12, 2)`; `JSONB` → `Json @db.JsonB`; `INET` → `String @db.Inet`; `BIGINT` → `BigInt`.
- Table, field, enum, and enum-value names preserved exactly; no renames, no redesigns.
- `updated_at` keeps `@default(now())` only — no `@updatedAt` (FLAG F6).
- The partial index on `reminders` is declared as a plain `@@index`; the `WHERE status = 'pending'` clause must be added in raw migration SQL (FLAG F7).
- **Migration comparison (Prisma-generated migration SQL vs the original schema): NOT YET DONE.** It requires a live PostgreSQL instance and a `prisma migrate diff` run. That is Phase 2 work and is explicitly not claimed here.

## 8. Verification checklist — COMPLETE (Phase 1)

- [x] Read the complete file; recorded source, date received, and byte size. — `schema.sql`, received 2026-11-29, 230 lines, 11,737 bytes.
- [x] Generated the Prisma schema from the SQL. — `prisma/schema.prisma`.
- [x] Preserved table names and field types — every table confirmed against the brief's expected names (§1); all 97 columns listed in §5.
- [x] Preserved relationships and constraints — 13 FKs (§4) and 5 unique constraints (§4) listed.
- [x] Verified nullable and required fields — full inventory in §5 (24 `NOT NULL` occurrences).
- [x] Verified indexes and unique constraints — 8 indexes (§3), 5 unique constraints (§4).
- [x] Verified enums and default values — 6 enums (§2), 36 `DEFAULT` occurrences.
- [ ] Compared Prisma-generated migration SQL with the original schema — **NOT DONE; requires a live PostgreSQL instance. Phase 2.**
- [x] Documented unsupported / ambiguous mappings — FLAG F7 (partial index), FLAG F6 (`updated_at`), FLAG F8c (no version history), FLAG F8d/e (missing `reminder_type` / provenance columns).
- [x] Confirmed no full bank account numbers are stored — SQL stores `account_last4` (VARCHAR(4)) only; app validation must reject full numbers.
- [x] Confirmed sensitive fields requiring application-layer encryption are identified — FLAG F5 (`utr_reference`, `beneficiary_upi_id`, `beneficiary_account`, `account_last4`).
- [x] Confirmed audit-log design records events without copying sensitive field contents — `audit_log` has action + ids only (FLAG F8g).
- [ ] Seed `fraud_categories` and `bank_directory` per the Phase 0 rule, with provenance and verification dates — **NOT DONE; Phase 2.** `bank_directory` has no seed rows in the SQL; `fraud_categories` seed values are flagged unverified (FLAG F1).
- [ ] Wrote the completed `DATA_DICTIONARY.md` from the verified schema — **NOT DONE; Phase 2.** (§5 above is the inventory it will be built from.)

## 9. What Phase 1 may build without a live database

Schema-independent work only (already done in this phase): API contracts (`API_CONTRACTS.md`), design tokens (`DESIGN_TOKENS.md`), the Prisma schema above (generated, unapplied), and this document. No migration has been run, no seed script has been executed, and no data has been inserted anywhere.
