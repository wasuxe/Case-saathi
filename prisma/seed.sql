-- ============================================================
-- CaseSaathi — Seed data (idempotent)
-- UNAPPLIED. No live PostgreSQL instance exists in this
-- environment. This file has NOT been run against any database.
-- Apply only after migration 0001_init, against a live Postgres,
-- with DATABASE_URL set server-side. Never run from the browser.
--
-- PROVENANCE: every row below is documented in
-- docs/SEED_MANIFEST.md with source_url + verified_on.
-- The SQL schema has NO verification_status / source_url /
-- verified_on columns (DATABASE_DESIGN.md FLAG F8e), so
-- provenance lives in the manifest, NOT in the database.
--
-- F1 — UNVERIFIED COLUMNS: fraud_categories.it_act_sections
-- and ncrp_subcategory values are UNVERIFIED (Phase 0 report
-- §5.1, §7.2). They are seeded here because the supplied
-- schema.sql contains them, but the app must NEVER auto-print
-- them in generated documents and must show them only as
-- "unverified — do not rely on". If the schema owner verifies
-- them against an official source, update the manifest first.
--
-- BANK DIRECTORY RULE (Phase 0): only SBI and HDFC are seeded.
-- All other banks: NO rows. The app shows the safe fallback
-- ("check your bank's official website or the back of your card")
-- for any bank without a verified row. The seed script refuses
-- to insert a number without provenance (see prisma/seed.ts
-- validateSeedData()).
--
-- SCHEMA LIMITATION: bank_directory has ONE fraud_helpline and
-- ONE customer_care column per bank. Verified numbers that do
-- not fit are listed in the manifest as verified-but-not-stored.
-- In particular HDFC's dispute numbers (1800 202 6161 /
-- 1860 267 6161) are a SEPARATE purpose from its unauthorised-
-- transaction number (1800 258 6161) and must NOT be merged.
-- avg_resolution_days is left NULL: no verified source exists
-- (FLAG F4; HDFC's "up to 10 working days" is the bank's own
-- Level-1 service target, not an average resolution time).
-- ============================================================

-- --- 1. fraud_categories (from schema.sql seed block, verbatim values) ---
INSERT INTO fraud_categories (category_code, display_name, ncrp_subcategory, it_act_sections, description) VALUES
('QR_SCAN_SCAM', 'Scanned a QR code and lost money', 'UPI Related Frauds', '66C, 66D', 'Victim scanned a QR code believing it would receive money, but it authorized a payment instead.'),
('FAKE_COLLECT_REQUEST', 'Got a fake collect request', 'UPI Related Frauds', '66C, 66D', 'Victim approved a UPI collect request disguised as a refund or incoming payment.'),
('OTP_PIN_PHISHING', 'Received a call/SMS asking for OTP/PIN', 'Online Financial Fraud', '66C, 66D, 419', 'Victim was socially engineered into revealing OTP/PIN over call or SMS.'),
('UNAUTHORIZED_TXN', 'Unauthorized transaction I never made', 'Online Financial Fraud', '66C, 420', 'Transaction occurred without victim''s knowledge or consent.'),
('INVESTMENT_JOB_SCAM', 'Investment/job/lottery scam', 'Other Cyber Crime', '420, 66D', 'Victim was lured through a fake investment, job, or lottery scheme.')
ON CONFLICT (category_code) DO NOTHING;

-- --- 2. bank_directory: State Bank of India (VERIFIED, S14) ---
-- fraud_helpline = unauthorised-transaction reporting 1800 11 1109
-- customer_care  = first general contact-centre number 1800 1234
-- dispute_portal_url = SBI online grievance portal (verified, S14)
-- Other verified SBI general numbers (1800 2100, 1800 11 2211,
-- 1800 425 3800) and 94491 12211 do not fit the single-column
-- schema; see SEED_MANIFEST.md. They are NOT invented here.
INSERT INTO bank_directory (bank_name, fraud_helpline, customer_care, dispute_portal_url, avg_resolution_days) VALUES
('State Bank of India', '1800 11 1109', '1800 1234', 'https://crcf.sbi.co.in/ccf/', NULL)
ON CONFLICT (bank_name) DO NOTHING;

-- --- 3. bank_directory: HDFC Bank (VERIFIED, S15) ---
-- fraud_helpline = unauthorised card/NetBanking/UPI 1800 258 6161
-- customer_care  = general customer care 1800 1600
-- dispute_portal_url = NULL: no HDFC dispute-portal URL was
-- verified in the Phase 0 research. Do NOT invent one.
INSERT INTO bank_directory (bank_name, fraud_helpline, customer_care, dispute_portal_url, avg_resolution_days) VALUES
('HDFC Bank', '1800 258 6161', '1800 1600', NULL, NULL)
ON CONFLICT (bank_name) DO NOTHING;

-- --- 4. Deliberately NOT seeded ---
-- ICICI, Axis, Kotak, PNB, Bank of Baroda, Yes Bank and every
-- other bank: no verified numbers from their own official sites
-- in the Phase 0 research. No rows are inserted for them.
