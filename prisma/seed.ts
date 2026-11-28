/**
 * CaseSaathi — Seed data (TypeScript source of truth)
 *
 * STATUS: data + validation only. This module performs NO database
 * calls and imports NO database client. Applying the seed requires
 * a live PostgreSQL instance and a Prisma client (DATABASE_URL
 * set server-side). Run `prisma/seed.sql` — generated from the
 * arrays below — or wire these arrays into a Prisma seed runner.
 * Do NOT claim the seed has been applied: it has not.
 *
 * PROVENANCE: every row carries source_url + verified_on in this
 * file and in docs/SEED_MANIFEST.md. The SQL schema has no
 * provenance columns (DATABASE_DESIGN.md FLAG F8e), so provenance
 * lives here and in the manifest, not in the database.
 *
 * F1 — UNVERIFIED: fraud_categories.it_act_sections and
 * ncrp_subcategory values are UNVERIFIED (Phase 0 report §5.1,
 * §7.2). verification_status is 'unverified' on every category
 * row. The app must NEVER auto-print these fields in generated
 * documents and must show them only as "unverified — do not
 * rely on".
 */

export type VerificationStatus = 'verified' | 'unverified';

export interface FraudCategorySeed {
  category_code: string;
  display_name: string;
  ncrp_subcategory: string;
  it_act_sections: string;
  description: string;
  /** F1: always 'unverified' for it_act_sections + ncrp_subcategory. */
  verification_status: VerificationStatus;
  /** Where the display_name/description came from (the supplied SQL). */
  source: string;
}

export interface BankDirectorySeed {
  bank_name: string;
  fraud_helpline: string | null;
  customer_care: string | null;
  dispute_portal_url: string | null;
  /** FLAG F4: always null — no verified source exists. */
  avg_resolution_days: null;
  verification_status: VerificationStatus;
  source_url: string;
  verified_on: string; // ISO date, e.g. '2026-11-29'
  /** Verified numbers that do not fit the single-column schema. */
  verified_but_not_stored: { purpose: string; number: string }[];
}

/** The 5 seed rows from schema.sql, values verbatim. */
export const FRAUD_CATEGORIES: FraudCategorySeed[] = [
  {
    category_code: 'QR_SCAN_SCAM',
    display_name: 'Scanned a QR code and lost money',
    ncrp_subcategory: 'UPI Related Frauds',
    it_act_sections: '66C, 66D',
    description:
      'Victim scanned a QR code believing it would receive money, but it authorized a payment instead.',
    verification_status: 'unverified',
    source: 'supplied schema.sql seed block (received 2026-11-29)',
  },
  {
    category_code: 'FAKE_COLLECT_REQUEST',
    display_name: 'Got a fake collect request',
    ncrp_subcategory: 'UPI Related Frauds',
    it_act_sections: '66C, 66D',
    description:
      'Victim approved a UPI collect request disguised as a refund or incoming payment.',
    verification_status: 'unverified',
    source: 'supplied schema.sql seed block (received 2026-11-29)',
  },
  {
    category_code: 'OTP_PIN_PHISHING',
    display_name: 'Received a call/SMS asking for OTP/PIN',
    ncrp_subcategory: 'Online Financial Fraud',
    it_act_sections: '66C, 66D, 419',
    description:
      'Victim was socially engineered into revealing OTP/PIN over call or SMS.',
    verification_status: 'unverified',
    source: 'supplied schema.sql seed block (received 2026-11-29)',
  },
  {
    category_code: 'UNAUTHORIZED_TXN',
    display_name: 'Unauthorized transaction I never made',
    ncrp_subcategory: 'Online Financial Fraud',
    it_act_sections: '66C, 420',
    description: "Transaction occurred without victim's knowledge or consent.",
    verification_status: 'unverified',
    source: 'supplied schema.sql seed block (received 2026-11-29)',
  },
  {
    category_code: 'INVESTMENT_JOB_SCAM',
    display_name: 'Investment/job/lottery scam',
    ncrp_subcategory: 'Other Cyber Crime',
    it_act_sections: '420, 66D',
    description:
      'Victim was lured through a fake investment, job, or lottery scheme.',
    verification_status: 'unverified',
    source: 'supplied schema.sql seed block (received 2026-11-29)',
  },
];

/**
 * Bank directory: ONLY SBI and HDFC are seeded (Phase 0 rule).
 * Every other bank: no row. The app must show the safe fallback
 * for unseeded banks. A seed row is refused without provenance —
 * see validateSeedData().
 */
export const BANK_DIRECTORY: BankDirectorySeed[] = [
  {
    bank_name: 'State Bank of India',
    fraud_helpline: '1800 11 1109', // unauthorised-transaction reporting
    customer_care: '1800 1234', // general contact centre (first of four)
    dispute_portal_url: 'https://crcf.sbi.co.in/ccf/',
    avg_resolution_days: null,
    verification_status: 'verified',
    source_url:
      'https://sbi.bank.in/web/customer-care/contact-centre ; https://sbi.bank.in/en/web/contact-us/contact-us',
    verified_on: '2026-11-29',
    verified_but_not_stored: [
      { purpose: 'General contact centre', number: '1800 2100' },
      { purpose: 'General contact centre', number: '1800 11 2211' },
      { purpose: 'General contact centre', number: '1800 425 3800' },
      { purpose: 'Unauthorised-transaction reporting (mobile)', number: '94491 12211' },
    ],
  },
  {
    bank_name: 'HDFC Bank',
    fraud_helpline: '1800 258 6161', // unauthorised card / NetBanking / UPI
    customer_care: '1800 1600', // general customer care (first of two)
    dispute_portal_url: null, // no HDFC dispute-portal URL verified (Phase 0)
    avg_resolution_days: null,
    verification_status: 'verified',
    source_url:
      'https://www.hdfc.bank.in/upi/report-frauds ; https://www.hdfc.bank.in/contact-us/customer-care ; https://v.hdfc.bank.in/htdocs/common/other/Unauthorized_Electronic_Banking/index.html',
    verified_on: '2026-11-29',
    verified_but_not_stored: [
      { purpose: 'General customer care', number: '1800 2600' },
      { purpose: 'Complaints (general)', number: '1800 258 3838' },
      // Kept SEPARATE on purpose: HDFC labels "dispute" numbers
      // differently from its "unauthorised transaction" number.
      // Never merge them into fraud_helpline.
      { purpose: 'Disputes (as labelled by HDFC)', number: '1800 202 6161' },
      { purpose: 'Disputes (as labelled by HDFC)', number: '1860 267 6161' },
    ],
  },
];

/**
 * Refuses to seed any bank row that lacks provenance, and any
 * category row whose verification_status is not stated.
 * Throws an Error naming the offending row; callers must not
 * catch-and-continue past this.
 */
export function validateSeedData(
  categories: FraudCategorySeed[] = FRAUD_CATEGORIES,
  banks: BankDirectorySeed[] = BANK_DIRECTORY,
): { categories: number; banks: number } {
  if (categories.length === 0) throw new Error('Seed refused: no fraud_categories rows.');
  for (const c of categories) {
    if (!c.category_code || !c.display_name) {
      throw new Error(`Seed refused: fraud_category missing code/display_name: ${JSON.stringify(c)}`);
    }
    if (c.verification_status !== 'unverified' && c.verification_status !== 'verified') {
      throw new Error(`Seed refused: ${c.category_code} has no verification_status.`);
    }
  }
  const codes = new Set<string>();
  for (const c of categories) {
    if (codes.has(c.category_code)) throw new Error(`Seed refused: duplicate category_code ${c.category_code}.`);
    codes.add(c.category_code);
  }
  for (const b of banks) {
    if (!b.bank_name) throw new Error('Seed refused: bank row missing bank_name.');
    if (b.verification_status !== 'verified') {
      throw new Error(`Seed refused: ${b.bank_name} is not verified — no row without provenance.`);
    }
    if (!b.source_url || !b.verified_on) {
      throw new Error(`Seed refused: ${b.bank_name} lacks source_url / verified_on.`);
    }
    if (b.avg_resolution_days !== null) {
      throw new Error(`Seed refused: ${b.bank_name} avg_resolution_days must be null (FLAG F4, no verified source).`);
    }
  }
  return { categories: categories.length, banks: banks.length };
}

/** Render the idempotent INSERT statements (mirrors prisma/seed.sql). */
export function buildSeedStatements(): string {
  validateSeedData();
  const esc = (s: string) => s.replace(/'/g, "''");
  const lines: string[] = [
    '-- Generated from prisma/seed.ts — do not hand-edit; edit the arrays.',
  ];
  for (const c of FRAUD_CATEGORIES) {
    lines.push(
      `INSERT INTO fraud_categories (category_code, display_name, ncrp_subcategory, it_act_sections, description) VALUES ('${esc(c.category_code)}', '${esc(c.display_name)}', '${esc(c.ncrp_subcategory)}', '${esc(c.it_act_sections)}', '${esc(c.description)}') ON CONFLICT (category_code) DO NOTHING; -- F1: it_act_sections + ncrp_subcategory UNVERIFIED`,
    );
  }
  for (const b of BANK_DIRECTORY) {
    const url = b.dispute_portal_url ? `'${esc(b.dispute_portal_url)}'` : 'NULL';
    lines.push(
      `INSERT INTO bank_directory (bank_name, fraud_helpline, customer_care, dispute_portal_url, avg_resolution_days) VALUES ('${esc(b.bank_name)}', '${esc(b.fraud_helpline ?? '')}', '${esc(b.customer_care ?? '')}', ${url}, NULL) ON CONFLICT (bank_name) DO NOTHING; -- verified ${b.verified_on}, ${b.source_url}`,
    );
  }
  return lines.join('\n');
}
