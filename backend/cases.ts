/**
 * CaseSaathi — Fraud cases + intake wizard (Modules 02, 03, 05)
 *
 * Contract: docs/API_CONTRACTS.md §4. Pure validation + state
 * logic; NO database calls, NO imports of a DB client. The API
 * route layer calls these functions, then persists via Prisma.
 *
 * Enforced here (the SQL does NOT enforce them — DATABASE_DESIGN
 * FLAG F8): amount_lost > 0; transaction_datetime not in the
 * future; at least one of UTR / beneficiary identifier to leave
 * the transaction step; full bank account numbers rejected;
 * server-validated status transitions only; case_number format
 * FR-YYYY-NNNN with collision handling by the caller.
 *
 * RB-IOS gating (FLAG F3) lives in checkRbIosEligibility() and
 * is reused by documents.ts and the channel-filing route: a
 * 1930 / portal report alone NEVER satisfies the bank-first gate.
 */

export type CaseStatus =
  | 'draft'
  | 'golden_hour'
  | 'filed'
  | 'in_progress'
  | 'escalated'
  | 'resolved_recovered'
  | 'resolved_unrecovered'
  | 'closed';

export const CASE_STATUSES: CaseStatus[] = [
  'draft',
  'golden_hour',
  'filed',
  'in_progress',
  'escalated',
  'resolved_recovered',
  'resolved_unrecovered',
  'closed',
];

/** Server-validated status transitions only. The client cannot set an arbitrary status. */
export const STATUS_TRANSITIONS: Record<CaseStatus, CaseStatus[]> = {
  draft: ['golden_hour', 'closed'],
  golden_hour: ['filed', 'closed'],
  filed: ['in_progress', 'escalated', 'closed'],
  in_progress: ['escalated', 'resolved_recovered', 'resolved_unrecovered', 'closed'],
  escalated: ['in_progress', 'resolved_recovered', 'resolved_unrecovered', 'closed'],
  resolved_recovered: ['closed'],
  resolved_unrecovered: ['closed'],
  closed: [],
};

export class CaseError extends Error {
  code: 'VALIDATION_ERROR' | 'FORBIDDEN' | 'CONFLICT';
  field?: string;
  constructor(code: CaseError['code'], message: string, field?: string) {
    super(message);
    this.name = 'CaseError';
    this.code = code;
    this.field = field;
  }
}

export function transitionStatus(current: CaseStatus, next: CaseStatus): CaseStatus {
  if (current === next) return current;
  if (!STATUS_TRANSITIONS[current].includes(next)) {
    throw new CaseError(
      'VALIDATION_ERROR',
      `A case cannot move from ${current} to ${next}.`,
      'status',
    );
  }
  return next;
}

/** FR-YYYY-NNNN, e.g. FR-2026-0231. Sequence is per-year, zero-padded to 4. */
export function generateCaseNumber(year: number, sequence: number): string {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new CaseError('VALIDATION_ERROR', 'Invalid year for case number.', 'case_number');
  }
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > 9999) {
    throw new CaseError('VALIDATION_ERROR', 'Case sequence must be 1–9999 for the year.', 'case_number');
  }
  return `FR-${year}-${String(sequence).padStart(4, '0')}`;
}

export function parseCaseNumber(caseNumber: string): { year: number; sequence: number } {
  const m = /^FR-(\d{4})-(\d{4})$/.exec(caseNumber);
  if (!m) throw new CaseError('VALIDATION_ERROR', 'Case number must look like FR-2026-0231.', 'case_number');
  return { year: Number(m[1]), sequence: Number(m[2]) };
}

/**
 * amount_lost: required, decimal, > 0 (FLAG F8a — no CHECK in the
 * SQL), max 2 decimal places, fits NUMERIC(12,2): < 10,000,000,000.
 * Accepts a string (JSON decimal) or a number; returns a string
 * with exactly 2 decimal places for storage.
 */
export function validateAmountLost(input: unknown): string {
  const raw = typeof input === 'number' ? String(input) : input;
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw new CaseError('VALIDATION_ERROR', 'Enter the amount you lost.', 'amount_lost');
  }
  if (!/^\d+(\.\d{1,2})?$/.test(raw.trim())) {
    throw new CaseError('VALIDATION_ERROR', 'Amount must be a number with at most 2 decimal places.', 'amount_lost');
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new CaseError('VALIDATION_ERROR', 'Amount lost must be more than zero.', 'amount_lost');
  }
  if (value >= 10_000_000_000) {
    throw new CaseError('VALIDATION_ERROR', 'Amount is too large to record.', 'amount_lost');
  }
  return value.toFixed(2);
}

/** UTR: 1–50 chars, alphanumeric (UPI transaction reference). */
export function validateUtr(input: unknown): string | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input !== 'string' || !/^[A-Za-z0-9]{1,50}$/.test(input.trim())) {
    throw new CaseError('VALIDATION_ERROR', 'UTR must be 1–50 letters or digits.', 'utr_reference');
  }
  return input.trim();
}

/** Beneficiary UPI ID: name@bank shape when supplied. */
export function validateBeneficiaryUpi(input: unknown): string | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input !== 'string' || !/^[A-Za-z0-9._-]{2,50}@[A-Za-z]{2,50}$/.test(input.trim())) {
    throw new CaseError('VALIDATION_ERROR', 'Beneficiary UPI ID must look like name@bank.', 'beneficiary_upi_id');
  }
  return input.trim();
}

/** Beneficiary account: digits only, 9–18 chars when supplied. Never a full number in logs. */
export function validateBeneficiaryAccount(input: unknown): string | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input !== 'string' || !/^\d{9,18}$/.test(input.trim())) {
    throw new CaseError('VALIDATION_ERROR', 'Beneficiary account number must be 9–18 digits.', 'beneficiary_account');
  }
  return input.trim();
}

/** Transaction date/time must not be in the future. */
export function validateTransactionDatetime(input: unknown, nowMs: number = Date.now()): Date {
  if (typeof input !== 'string' && !(input instanceof Date)) {
    throw new CaseError('VALIDATION_ERROR', 'Enter the date and time of the transaction.', 'transaction_datetime');
  }
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) {
    throw new CaseError('VALIDATION_ERROR', 'That date and time is not valid.', 'transaction_datetime');
  }
  if (d.getTime() > nowMs) {
    throw new CaseError('VALIDATION_ERROR', 'The transaction cannot be in the future.', 'transaction_datetime');
  }
  return d;
}

/** Narrative: the user's own words, 20–5000 chars. The LLM receives ONLY this field. */
export function validateNarrative(input: unknown): string {
  if (typeof input !== 'string' || input.trim().length < 20) {
    throw new CaseError(
      'VALIDATION_ERROR',
      'Tell us what happened in your own words (at least 20 characters).',
      'narrative_raw',
    );
  }
  if (input.trim().length > 5000) {
    throw new CaseError('VALIDATION_ERROR', 'Your account is too long — keep it under 5000 characters.', 'narrative_raw');
  }
  return input.trim();
}

/**
 * Transaction step rule (API_CONTRACTS.md §4): at least one of
 * UTR / beneficiary UPI / beneficiary account is required to
 * leave this step — a case with neither cannot generate a bank
 * letter. Call after validating the individual fields.
 */
export function requireTransactionIdentifier(input: {
  utr_reference?: string | null;
  beneficiary_upi_id?: string | null;
  beneficiary_account?: string | null;
}): void {
  if (!input.utr_reference && !input.beneficiary_upi_id && !input.beneficiary_account) {
    throw new CaseError(
      'VALIDATION_ERROR',
      'Add the UTR or the beneficiary UPI ID / account — the bank letter needs one of them.',
      'utr_reference',
    );
  }
}

/** Bank account last-4: exactly 4 digits. Full account numbers are rejected outright. */
export function validateAccountLast4(input: unknown): string | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input !== 'string' || !/^\d{4}$/.test(input.trim())) {
    throw new CaseError(
      'VALIDATION_ERROR',
      'Enter only the last 4 digits of the account. Never store a full account number.',
      'account_last4',
    );
  }
  return input.trim();
}

export function rejectFullAccountNumber(input: unknown): void {
  if (typeof input === 'string' && /^\d{9,18}$/.test(input.trim())) {
    throw new CaseError(
      'VALIDATION_ERROR',
      'Never store full account numbers. Enter only the last 4 digits.',
      'account_last4',
    );
  }
}

// ---------------------------------------------------------------------------
// RB-IOS 2026 eligibility (RBI FAQ Q16/Q17 — S9). FLAG F3.
// ---------------------------------------------------------------------------

export interface RbIosInput {
  /** Is the entity a covered regulated entity (FAQ Q13)? */
  covered_entity: boolean;
  /** Did the user first complain to the entity, with proof (ack no. + date)? */
  bank_complaint_with_proof: boolean;
  /** Date the bank complaint was received, if known. */
  bank_complaint_received_at: Date | string | null;
  /** Has the user received a reply/resolution from the entity? */
  received_reply: boolean;
  /** Is the user dissatisfied with the reply/resolution? */
  dissatisfied_with_reply: boolean;
  /** Date of the entity's last communication, if any. */
  last_communication_at: Date | string | null;
  /** Longer RBI/NPCI/Card Network timeline in days, if one applies. */
  longer_timeline_days?: number | null;
  /** Was the complaint to the entity made within the Limitation Act, 1963 period? */
  within_limitation: boolean;
  /** Is the same grievance pending/settled before a court, tribunal or arbitrator? */
  pending_before_forum?: boolean;
}

export interface RbIosResult {
  eligible: boolean;
  unmet_gates: string[];
  /** First date an Ombudsman complaint may be filed (bank complaint + 30d or longer timeline). */
  window_opens_at: Date | null;
  /** Last date it may be filed (90 days after the timeline expires or last communication). */
  window_closes_at: Date | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function checkRbIosEligibility(input: RbIosInput, nowMs: number = Date.now()): RbIosResult {
  const unmet: string[] = [];
  if (!input.covered_entity) unmet.push('covered_entity: the entity is not covered by RB-IOS 2026 (FAQ Q13).');
  if (!input.bank_complaint_with_proof) {
    unmet.push('bank_first: you must first complain to the bank / regulated entity, with proof (FAQ Q16). A 1930 / portal report alone does not satisfy this gate.');
  }
  if (!input.within_limitation) unmet.push('limitation: the complaint to the entity was made after the Limitation Act, 1963 period (FAQ Q16).');
  if (input.pending_before_forum) unmet.push('forum: the same grievance is pending or settled before a court, tribunal or arbitrator (FAQ Q16).');

  const waitDays = Math.max(30, input.longer_timeline_days ?? 0);
  const receivedAt = input.bank_complaint_received_at ? new Date(input.bank_complaint_received_at) : null;
  const windowOpensAt = receivedAt && !Number.isNaN(receivedAt.getTime())
    ? new Date(receivedAt.getTime() + waitDays * DAY_MS)
    : null;
  const waitElapsed = windowOpensAt ? nowMs >= windowOpensAt.getTime() : false;
  const canFileOnReply = input.received_reply && input.dissatisfied_with_reply;
  if (!waitElapsed && !canFileOnReply) {
    unmet.push(
      `waiting_period: file only after ${waitDays} days without a reply, or after an unsatisfactory reply (FAQ Q17).` +
      (windowOpensAt ? ` Earliest date: ${windowOpensAt.toISOString().slice(0, 10)}.` : ''),
    );
  }

  const lastComm = input.last_communication_at ? new Date(input.last_communication_at) : null;
  const anchorMs = Math.max(
    windowOpensAt ? windowOpensAt.getTime() : 0,
    lastComm && !Number.isNaN(lastComm.getTime()) ? lastComm.getTime() : 0,
  );
  const windowClosesAt = anchorMs > 0 ? new Date(anchorMs + 90 * DAY_MS) : null;
  if (windowClosesAt && nowMs > windowClosesAt.getTime()) {
    unmet.push('window_closed: the 90-day filing window has expired (FAQ Q17).');
  }

  return { eligible: unmet.length === 0, unmet_gates: unmet, window_opens_at: windowOpensAt, window_closes_at: windowClosesAt };
}

/** A draft case object (shape only — persistence is the API layer's job). */
export interface CaseDraftInput {
  fraud_category_id: string;
  bank_account_id?: string | null;
  amount_lost: unknown;
  currency?: string;
  transaction_datetime?: unknown;
  utr_reference?: unknown;
  beneficiary_upi_id?: unknown;
  beneficiary_account?: unknown;
  narrative_raw?: unknown;
}

export function validateCaseDraft(input: CaseDraftInput, nowMs: number = Date.now()): {
  fraud_category_id: string;
  bank_account_id: string | null;
  amount_lost: string;
  currency: string;
  transaction_datetime: Date | null;
  utr_reference: string | null;
  beneficiary_upi_id: string | null;
  beneficiary_account: string | null;
  narrative_raw: string | null;
} {
  if (!input.fraud_category_id || typeof input.fraud_category_id !== 'string') {
    throw new CaseError('VALIDATION_ERROR', 'Choose the type of fraud first.', 'fraud_category_id');
  }
  const amount_lost = validateAmountLost(input.amount_lost);
  const currency = input.currency ?? 'INR';
  if (currency !== 'INR') {
    throw new CaseError('VALIDATION_ERROR', 'Only INR cases are supported for now.', 'currency');
  }
  const transaction_datetime = input.transaction_datetime
    ? validateTransactionDatetime(input.transaction_datetime, nowMs)
    : null;
  const utr_reference = validateUtr(input.utr_reference);
  const beneficiary_upi_id = validateBeneficiaryUpi(input.beneficiary_upi_id);
  const beneficiary_account = validateBeneficiaryAccount(input.beneficiary_account);
  const narrative_raw = input.narrative_raw === undefined || input.narrative_raw === null || input.narrative_raw === ''
    ? null
    : validateNarrative(input.narrative_raw);
  return {
    fraud_category_id: input.fraud_category_id,
    bank_account_id: input.bank_account_id ?? null,
    amount_lost,
    currency,
    transaction_datetime,
    utr_reference,
    beneficiary_upi_id,
    beneficiary_account,
    narrative_raw,
  };
}
