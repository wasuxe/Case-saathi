-- ============================================================
-- CaseSaathi — Migration 0001_init
-- UNAPPLIED. No live PostgreSQL instance exists in this
-- environment. This file has NOT been run against any database.
-- `prisma migrate` / `prisma db push` have NOT been executed.
-- Do NOT describe the database as deployed, migrated, or live.
--
-- DERIVATION: the DDL + seed INSERT below are copied VERBATIM
-- from ~/workspace/casesaathi/schema.sql (received 2026-11-29,
-- 230 lines, 11,737 bytes). The ONLY difference between this
-- file and schema.sql is this header comment block.
-- Static diff (run 2026-11-29): `diff schema.sql
-- prisma/migrations/0001_init/migration.sql` shows ONLY the
-- header lines above as additions; zero changes to any DDL,
-- enum, constraint, index, default, or seed row.
--
-- FLAGS (see docs/DATABASE_DESIGN.md, F1–F9):
--   F1: fraud_categories.it_act_sections / ncrp_subcategory
--       seed values are UNVERIFIED — never auto-print them.
--   F7: idx_reminders_remind_at is created here WITH its
--       WHERE status = 'pending' clause (Prisma cannot express
--       a partial index; this raw SQL is the authoritative form).
--   F9: AES-256-GCM ciphertext envelopes exceed the VARCHAR(50)
--       / VARCHAR(4) columns for encrypted fields (see
--       backend/encryption.ts fitsColumn). A follow-up migration
--       must widen those columns or move ciphertext elsewhere;
--       this migration does NOT silently change the SQL.
-- ============================================================

-- ============================================================
-- Post-Fraud Dispute Copilot — Database Schema (PostgreSQL)
-- ============================================================
-- Conventions:
--   - All primary keys are UUIDs (gen_random_uuid())
--   - All tables have created_at / updated_at timestamps
--   - Sensitive fields (UTR, account numbers) are stored but
--     should be encrypted at rest at the application/column level
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- for gen_random_uuid()

-- ============================================================
-- 1. USERS
-- ============================================================
CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number        VARCHAR(15) UNIQUE NOT NULL,       -- +91XXXXXXXXXX
    full_name           VARCHAR(100),
    email               VARCHAR(150),
    preferred_language  VARCHAR(10) DEFAULT 'en',           -- en, hi, te, ta, etc.
    is_phone_verified   BOOLEAN DEFAULT FALSE,
    created_at          TIMESTAMPTZ DEFAULT now(),
    updated_at          TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 2. USER BANK ACCOUNTS (user can have multiple)
-- ============================================================
CREATE TABLE bank_accounts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bank_name           VARCHAR(100) NOT NULL,
    account_last4       VARCHAR(4),                         -- never store full account number
    upi_id              VARCHAR(100),
    bank_fraud_helpline VARCHAR(20),                         -- cached from lookup table below
    created_at          TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 3. LOOKUP: BANK DIRECTORY (fraud helplines, dispute portals)
-- ============================================================
CREATE TABLE bank_directory (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bank_name           VARCHAR(100) UNIQUE NOT NULL,
    fraud_helpline      VARCHAR(20),
    customer_care       VARCHAR(20),
    dispute_portal_url  TEXT,
    avg_resolution_days INTEGER,                             -- for reminder scheduling
    updated_at          TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- 4. LOOKUP: FRAUD CATEGORIES (drives which legal template is used)
-- ============================================================
CREATE TABLE fraud_categories (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_code       VARCHAR(50) UNIQUE NOT NULL,         -- e.g. 'QR_SCAN_SCAM'
    display_name        VARCHAR(150) NOT NULL,                -- "Scanned a QR code and lost money"
    ncrp_subcategory     VARCHAR(150),                        -- maps to NCRP's own taxonomy
    it_act_sections      VARCHAR(100),                        -- e.g. "66C, 66D"
    description          TEXT
);

-- ============================================================
-- 5. FRAUD CASES (core entity)
-- ============================================================
CREATE TYPE case_status AS ENUM (
    'draft', 'golden_hour', 'filed', 'in_progress',
    'escalated', 'resolved_recovered', 'resolved_unrecovered', 'closed'
);

CREATE TABLE fraud_cases (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_number         VARCHAR(30) UNIQUE NOT NULL,          -- human-friendly e.g. FR-2026-0231
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bank_account_id     UUID REFERENCES bank_accounts(id),
    fraud_category_id   UUID REFERENCES fraud_categories(id),

    amount_lost         NUMERIC(12,2) NOT NULL,
    currency            VARCHAR(3) DEFAULT 'INR',
    transaction_datetime TIMESTAMPTZ,
    utr_reference        VARCHAR(50),                         -- UPI transaction ref
    beneficiary_upi_id    VARCHAR(100),
    beneficiary_account   VARCHAR(50),

    narrative_raw        TEXT,                                -- user's own words (intake)
    narrative_generated   TEXT,                                -- LLM-polished chronological summary

    status                case_status DEFAULT 'draft',
    reported_within_golden_hour BOOLEAN DEFAULT FALSE,

    created_at            TIMESTAMPTZ DEFAULT now(),
    updated_at            TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_fraud_cases_user_id ON fraud_cases(user_id);
CREATE INDEX idx_fraud_cases_status ON fraud_cases(status);

-- ============================================================
-- 6. EVIDENCE (screenshots, call recordings, chat logs)
-- ============================================================
CREATE TYPE evidence_type AS ENUM (
    'screenshot_transaction', 'screenshot_chat', 'call_recording',
    'sms_screenshot', 'bank_statement', 'other'
);

CREATE TABLE evidence (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id             UUID NOT NULL REFERENCES fraud_cases(id) ON DELETE CASCADE,
    evidence_type       evidence_type NOT NULL,
    file_url            TEXT NOT NULL,                        -- S3 / Firebase Storage path
    file_name           VARCHAR(255),
    file_size_bytes     BIGINT,
    uploaded_at         TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_evidence_case_id ON evidence(case_id);

-- ============================================================
-- 7. GENERATED DOCUMENTS (bank letter, NCRP draft, helpline script)
-- ============================================================
CREATE TYPE document_type AS ENUM (
    'bank_complaint_letter', 'ncrp_draft', 'helpline_talking_points',
    'ombudsman_escalation', 'npci_dispute_draft'
);

CREATE TABLE generated_documents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id             UUID NOT NULL REFERENCES fraud_cases(id) ON DELETE CASCADE,
    document_type       document_type NOT NULL,
    content             TEXT NOT NULL,                        -- final editable text
    content_version     INTEGER DEFAULT 1,                     -- bumped on each user edit
    generated_by_ai     BOOLEAN DEFAULT TRUE,
    pdf_url             TEXT,                                  -- rendered PDF, if exported
    created_at          TIMESTAMPTZ DEFAULT now(),
    updated_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_documents_case_id ON generated_documents(case_id);

-- ============================================================
-- 8. COMPLAINT CHANNELS — tracks filing status per channel
-- ============================================================
CREATE TYPE channel_type AS ENUM ('bank', 'npci', 'ncrp', 'helpline_1930', 'ombudsman');
CREATE TYPE channel_status AS ENUM ('not_started', 'filed', 'acknowledged', 'rejected', 'resolved');

CREATE TABLE complaint_channels (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id             UUID NOT NULL REFERENCES fraud_cases(id) ON DELETE CASCADE,
    channel             channel_type NOT NULL,
    status              channel_status DEFAULT 'not_started',
    reference_number    VARCHAR(100),                          -- e.g. NCRP ack number, bank ticket ID
    filed_at            TIMESTAMPTZ,
    expected_resolution_by TIMESTAMPTZ,                         -- drives reminders
    notes               TEXT,
    created_at          TIMESTAMPTZ DEFAULT now(),
    updated_at          TIMESTAMPTZ DEFAULT now(),
    UNIQUE (case_id, channel)
);

CREATE INDEX idx_complaint_channels_case_id ON complaint_channels(case_id);

-- ============================================================
-- 9. CASE TIMELINE (audit trail / activity feed shown to user)
-- ============================================================
CREATE TABLE case_timeline (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id             UUID NOT NULL REFERENCES fraud_cases(id) ON DELETE CASCADE,
    event_type          VARCHAR(50) NOT NULL,                 -- 'document_generated', 'channel_filed', 'status_changed', 'reminder_sent'
    event_description   TEXT,
    metadata            JSONB,                                  -- flexible field for event-specific data
    created_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_timeline_case_id ON case_timeline(case_id);

-- ============================================================
-- 10. REMINDERS (scheduled follow-ups)
-- ============================================================
CREATE TYPE reminder_status AS ENUM ('pending', 'sent', 'dismissed', 'cancelled');

CREATE TABLE reminders (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_id             UUID NOT NULL REFERENCES fraud_cases(id) ON DELETE CASCADE,
    channel_id          UUID REFERENCES complaint_channels(id),
    remind_at           TIMESTAMPTZ NOT NULL,
    message             TEXT NOT NULL,
    status              reminder_status DEFAULT 'pending',
    created_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_reminders_remind_at ON reminders(remind_at) WHERE status = 'pending';

-- ============================================================
-- 11. AUDIT LOG (every sensitive action, for legal trail)
-- ============================================================
CREATE TABLE audit_log (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID REFERENCES users(id),
    case_id             UUID REFERENCES fraud_cases(id),
    action              VARCHAR(100) NOT NULL,                 -- 'document_edited', 'evidence_uploaded', 'case_created'
    ip_address          INET,
    user_agent          TEXT,
    created_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_audit_log_case_id ON audit_log(case_id);

-- ============================================================
-- 12. SCAM ADVISORIES (community awareness — optional feature)
-- ============================================================
CREATE TABLE scam_advisories (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title               VARCHAR(200) NOT NULL,
    description         TEXT,
    fraud_category_id   UUID REFERENCES fraud_categories(id),
    source              VARCHAR(100),                          -- e.g. 'I4C Advisory'
    published_at        TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- SAMPLE SEED DATA (fraud_categories) — extend as needed
-- ============================================================
INSERT INTO fraud_categories (category_code, display_name, ncrp_subcategory, it_act_sections, description) VALUES
('QR_SCAN_SCAM', 'Scanned a QR code and lost money', 'UPI Related Frauds', '66C, 66D', 'Victim scanned a QR code believing it would receive money, but it authorized a payment instead.'),
('FAKE_COLLECT_REQUEST', 'Got a fake collect request', 'UPI Related Frauds', '66C, 66D', 'Victim approved a UPI collect request disguised as a refund or incoming payment.'),
('OTP_PIN_PHISHING', 'Received a call/SMS asking for OTP/PIN', 'Online Financial Fraud', '66C, 66D, 419', 'Victim was socially engineered into revealing OTP/PIN over call or SMS.'),
('UNAUTHORIZED_TXN', 'Unauthorized transaction I never made', 'Online Financial Fraud', '66C, 420', 'Transaction occurred without victim''s knowledge or consent.'),
('INVESTMENT_JOB_SCAM', 'Investment/job/lottery scam', 'Other Cyber Crime', '420, 66D', 'Victim was lured through a fake investment, job, or lottery scheme.');
