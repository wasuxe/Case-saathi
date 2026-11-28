# CaseSaathi — Seed Manifest (provenance for every seed row)

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 2 — Database and Core Backend
**Date:** 29 November 2026 (IST)
**Status:** UNAPPLIED. No live PostgreSQL instance exists in this environment. Nothing here has been seeded live.
**Seed source files:** `prisma/seed.sql`, `prisma/seed.ts` (source of truth; `seed.sql` is generated from it).

## Why this file exists

The supplied SQL schema has **no** `verification_status`, `source_url`, or `verified_on` columns on `bank_directory` or `fraud_categories` (DATABASE_DESIGN.md FLAG F8e). The Phase 0 seed rule still requires provenance for every seed row, so provenance lives **here and in `prisma/seed.ts`**, not in the database. The seed script refuses to insert a bank row without provenance (`validateSeedData()` in `prisma/seed.ts`).

## 1. fraud_categories — 5 rows (from the supplied schema.sql seed block)

| category_code | display_name | ncrp_subcategory | it_act_sections | verification_status | Source |
|---|---|---|---|---|---|
| `QR_SCAN_SCAM` | Scanned a QR code and lost money | UPI Related Frauds | 66C, 66D | **unverified** | Supplied `schema.sql` seed block (received 2026-11-29) |
| `FAKE_COLLECT_REQUEST` | Got a fake collect request | UPI Related Frauds | 66C, 66D | **unverified** | Supplied `schema.sql` seed block (received 2026-11-29) |
| `OTP_PIN_PHISHING` | Received a call/SMS asking for OTP/PIN | Online Financial Fraud | 66C, 66D, 419 | **unverified** | Supplied `schema.sql` seed block (received 2026-11-29) |
| `UNAUTHORIZED_TXN` | Unauthorized transaction I never made | Online Financial Fraud | 66C, 420 | **unverified** | Supplied `schema.sql` seed block (received 2026-11-29) |
| `INVESTMENT_JOB_SCAM` | Investment/job/lottery scam | Other Cyber Crime | 420, 66D | **unverified** | Supplied `schema.sql` seed block (received 2026-11-29) |

**FLAG F1 — read this before using these rows:** `it_act_sections` (66C, 66D, 419, 420) and `ncrp_subcategory` (UPI Related Frauds / Online Financial Fraud / Other Cyber Crime) were **NOT verified on an official source** in the Phase 0 research (report §5.1, §7.2). The `display_name` and `description` are the product's own wording from the supplied SQL and are fine to show. The two flagged columns must **never** be auto-printed in generated documents and must be shown only as "unverified — do not rely on". The lookup API (`GET /api/v1/lookup/fraud-categories`) does not return them by default. If the schema owner verifies them against an official source, update this manifest first, then the seed.

## 2. bank_directory — 2 rows (verified, S14/S15)

Only SBI and HDFC are seeded. **All other banks: no rows.** The app must show the safe fallback for any unseeded bank ("check your bank's official website or the back of your card — never trust a number from a search result, SMS or call").

### State Bank of India — VERIFIED

| Field | Value |
|---|---|
| `bank_name` | State Bank of India |
| `fraud_helpline` (stored) | 1800 11 1109 — unauthorised-transaction reporting |
| `customer_care` (stored) | 1800 1234 — general contact centre (first of four) |
| `dispute_portal_url` (stored) | https://crcf.sbi.co.in/ccf/ — SBI online grievance portal |
| `avg_resolution_days` (stored) | NULL (FLAG F4 — no verified source) |
| `source_url` | https://sbi.bank.in/web/customer-care/contact-centre ; https://sbi.bank.in/en/web/contact-us/contact-us |
| `verified_on` | 2026-11-29 |
| Source register | S14 |

**Verified but NOT stored** (the schema has one `fraud_helpline` and one `customer_care` column per bank, so these do not fit — they are recorded here, not invented into the row):

| Purpose | Number |
|---|---|
| General contact centre | 1800 2100 |
| General contact centre | 1800 11 2211 |
| General contact centre | 1800 425 3800 |
| Unauthorised-transaction reporting (mobile) | 94491 12211 |

Also verified on the same pages: `contactcentre@sbi.co.in`, `report.phishing@sbi.co.in`. SBI's own guidance is: block the card first, then report to 1930 / cybercrime.gov.in, then use the grievance portal or a branch.

### HDFC Bank — VERIFIED

| Field | Value |
|---|---|
| `bank_name` | HDFC Bank |
| `fraud_helpline` (stored) | 1800 258 6161 — unauthorised Credit/Debit Card, NetBanking, UPI transactions |
| `customer_care` (stored) | 1800 1600 — general customer care (first of two) |
| `dispute_portal_url` (stored) | NULL — no HDFC dispute-portal URL was verified in the Phase 0 research. Do NOT invent one. |
| `avg_resolution_days` (stored) | NULL (FLAG F4 — no verified source; HDFC's "up to 10 working days" is the bank's own Level-1 service target, not an average resolution time) |
| `source_url` | https://www.hdfc.bank.in/upi/report-frauds ; https://www.hdfc.bank.in/contact-us/customer-care ; https://v.hdfc.bank.in/htdocs/common/other/Unauthorized_Electronic_Banking/index.html |
| `verified_on` | 2026-11-29 |
| Source register | S15 |

**Verified but NOT stored** (single-column schema limitation — recorded here):

| Purpose | Number |
|---|---|
| General customer care | 1800 2600 |
| Complaints (general) | 1800 258 3838 |
| Disputes (as labelled by HDFC on its unauthorised-transactions page) | 1800 202 6161 |
| Disputes (as labelled by HDFC on its unauthorised-transactions page) | 1860 267 6161 |

**Do NOT merge the two HDFC purposes.** HDFC labels "unauthorised transaction" (1800 258 6161) and "dispute" (1800 202 6161 / 1860 267 6161) on different official pages. The stored `fraud_helpline` is the unauthorised-transaction number only.

## 3. Deliberately NOT seeded

| Bank | Reason |
|---|---|
| ICICI, Axis, Kotak, PNB, Bank of Baroda, Yes Bank, and every other bank | No numbers verified from the bank's own official site in the Phase 0 research. A search restricted to official bank domains returned no usable result for those banks. No rows are inserted for them. |

## 4. How to add a bank later

1. Check the number on **that bank's own official website** (not a directory, not a search result, not an SMS).
2. Record `bank_name`, purpose-labelled numbers, `source_url`, and `verified_on` in this manifest.
3. Add the row to `prisma/seed.ts` (`BANK_DIRECTORY`) with the same provenance; `validateSeedData()` will refuse it without `source_url` + `verified_on`.
4. Regenerate `prisma/seed.sql` from `seed.ts` (`buildSeedStatements()`).
5. If the bank publishes more than one number per purpose, store the fraud number as `fraud_helpline` and the general number as `customer_care`; list the rest here as verified-but-not-stored.
