-- CaseSaathi — Migration 0002: widen encrypted columns (FLAG F9)
-- Status: DRAFT, UNAPPLIED — no live PostgreSQL exists in this environment.
-- Prepared 2026-11-29 (IST) during Phase 3 follow-up research.
--
-- Problem (DATABASE_DESIGN.md FLAG F9, backend/encryption.ts):
-- AES-256-GCM envelopes are ~110-200 chars (measured: 112 chars for a
-- 15-char UPI ID) and do NOT fit the VARCHAR columns in schema.sql:
--   fraud_cases.utr_reference       VARCHAR(50)
--   fraud_cases.beneficiary_upi_id  VARCHAR(100)
--   fraud_cases.beneficiary_account VARCHAR(50)
--   bank_accounts.account_last4     VARCHAR(4)
-- backend/encryption.ts encryptField() therefore throws COLUMN_TOO_SMALL
-- instead of truncating. Until this migration is applied, no encrypted
-- value can be stored live.
--
-- Decision needed from the schema owner (the user): apply this migration
-- (widen to TEXT) or keep schema.sql exactly as supplied. This file does
-- NOT change schema.sql itself — it is a follow-up migration on top of
-- 0001_init, which stays a verbatim copy of schema.sql.
--
-- Paired code change (do not apply the migration without it):
-- backend/encryption.ts COLUMN_WIDTHS still lists 50/100/50/4, so
-- encryptField() would keep throwing after widening. When this migration
-- is applied, update COLUMN_WIDTHS for these four fields to reflect TEXT
-- (or remove the fits check for them) and re-run the Phase 2 smoke test,
-- which must then show fitsColumn() == true for all four fields.
-- The Prisma schema needs no change: Prisma maps these columns to
-- String with no length, so no prisma/schema.prisma edit is required.
-- No data migration is needed: existing values (if any) are shorter
-- than TEXT and widening VARCHAR -> TEXT is safe in PostgreSQL.

ALTER TABLE fraud_cases
  ALTER COLUMN utr_reference TYPE TEXT,
  ALTER COLUMN beneficiary_upi_id TYPE TEXT,
  ALTER COLUMN beneficiary_account TYPE TEXT;

ALTER TABLE bank_accounts
  ALTER COLUMN account_last4 TYPE TEXT;
