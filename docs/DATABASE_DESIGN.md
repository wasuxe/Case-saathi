# CaseSaathi — Database Design

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 0 — Discovery and Research
**Date:** 29 November 2026 (IST)

---

## ⛔ STATUS: BLOCKED — NO DATABASE DESIGN EXISTS

**No `schema.sql` was supplied.** Per the brief (§6, absolute requirement), the database schema must be derived strictly from the user-supplied PostgreSQL `schema.sql`, and its fields, relationships, constraints, indexes, and column types must **not** be invented.

Therefore:

- **No tables are designed in this document.**
- **No fields, column types, nullability, defaults, enums, indexes, or unique constraints are specified.**
- **No Prisma models exist.**
- **No migrations exist.**
- **No seed data has been written.**

Any table or field list that appears in a later phase without a supplied `schema.sql` is unauthorised and must be rejected in review.

## 1. Expected table names (names only — from the brief)

The brief lists these expected tables. **Names only.** Nothing about their structure is stated here, because nothing about their structure is known.

- `users`
- `bank_accounts`
- `bank_directory`
- `fraud_categories`
- `fraud_cases`
- `evidence`
- `generated_documents`
- `complaint_channels`
- `case_timeline`
- `reminders`
- `audit_log`
- `scam_advisories`

No other table may be added without a schema change approved through the same process (see §4).

## 2. Dependencies

The database work depends on, in order:

1. **User supplies the complete `schema.sql`.** Until then, all of Phase 2 (Database and Core Backend) is blocked.
2. **Schema review** against the brief's expectations (table names above) — any table present in the SQL but not in the brief, or in the brief but missing from the SQL, is flagged, not silently added or dropped.
3. **Prisma schema generation** from the SQL, preserving table names, field types, relationships, constraints, nullable/required fields, indexes, unique constraints, enums, and defaults.
4. **Migration comparison:** Prisma-generated migration SQL compared with the original schema; any unsupported or ambiguous mapping documented.
5. **Seed-data verification** (see §3) before any seed script runs.

## 3. Seed-data rule — BLOCKED except SBI and HDFC

`fraud_categories` and `bank_directory` are to be populated from verified sources, with provenance and verification dates stored with the seed records or an accompanying source manifest.

**Bank directory seed rule (binding):**

- A bank record may only be marked `verified` with a `source_url` and `verified_on` date from **that bank's own official site**.
- **Only SBI and HDFC are verified in this run** (sources S14, S15 — see `REGULATORY_SOURCE_REGISTER.md`):
  - **SBI:** general 1800 1234 / 1800 2100 / 1800 11 2211 / 1800 425 3800; unauthorised-transaction reporting 1800 11 1109 (also 94491 12211); contactcentre@sbi.co.in; report.phishing@sbi.co.in; online grievance portal https://crcf.sbi.co.in/ccf/.
  - **HDFC:** unauthorised card/NetBanking/UPI 1800 258 6161; general 1800 1600 / 1800 2600; complaints 1800 258 3838; disputes 1800 202 6161 / 1860 267 6161 (keep unauthorised-transaction and dispute numbers as separate, purpose-labelled numbers — do not merge them).
- **All other banks are UNVERIFIED.** ICICI, Axis, Kotak, PNB, Bank of Baroda, Yes Bank, and every other bank's fraud / customer-care numbers were not verified in this run. **Never invent a customer-support telephone number.**
- For any unverified bank, the seed record (if one exists at all) must carry `verification_status = unverified`, and the app must show the safe fallback: "check the number on your bank's official website or the back of your card — never trust a number from a search result, SMS or call."
- The seed script must refuse to insert a number without `source_url` + `verified_on`.

**Fraud categories seed rule:** categories must come from verified structured reference information; no statutory sections may be attached unless verified (none were, beyond the general references in the research report §5).

## 4. Verification checklist — to run once `schema.sql` arrives

When the SQL is provided, the following must be completed and documented before any Prisma model is accepted:

- [ ] Read the complete file; record its source, date received, and byte size.
- [ ] Generate the Prisma schema from the SQL.
- [ ] Preserve table names and field types — list every table and confirm each matches the brief's expected names (or flag the difference).
- [ ] Preserve relationships and constraints — foreign keys, referential actions.
- [ ] Verify nullable and required fields — list each field's nullability against the SQL.
- [ ] Verify indexes and unique constraints — list each one.
- [ ] Verify enums and default values — list each one.
- [ ] Compare Prisma-generated migration SQL with the original schema — document every difference.
- [ ] Document any unsupported or ambiguous mapping — do not silently redesign the database.
- [ ] Confirm no full bank account numbers are stored (brief security rule) — if the SQL stores one, flag it as a security blocker and do not proceed until resolved.
- [ ] Confirm sensitive fields that require application-layer encryption (UTR, beneficiary information, account_last4 as required) are identified — encryption itself is application-layer, not a column type; record which fields it applies to.
- [ ] Confirm audit-log design records events without copying sensitive field contents.
- [ ] Seed `fraud_categories` and `bank_directory` only per §3, with provenance and verification dates.
- [ ] Write the completed `DATA_DICTIONARY.md` from the verified schema — not before.

## 5. What Phase 1 may build without the schema

Schema-independent work only:

- UI scaffolding and design tokens.
- API contracts (endpoint shapes, request/response validation rules — **without** inventing column names as contract fields where they would imply a schema; contracts must be marked "pending schema confirmation").
- Document template structures (placeholder names only, no invented fields).
- Offline sync design (IndexedDB draft shape is a client-side draft, not a database table — it must be mapped to the real schema once it arrives).
- Test harness and fixtures (fixtures must be labelled as placeholders, not as seed data).

## 6. Known issue

- **Blocker:** `schema.sql` missing. This blocks Phase 2 entirely and constrains Phase 1 to schema-independent scaffolding. No workaround (inventing a schema, using a guessed schema, or designing "provisional" tables) is permitted.
