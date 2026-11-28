/**
 * CaseSaathi — Deterministic document generation (Module 06)
 *
 * Contract: docs/API_CONTRACTS.md §7. Pure template logic; NO
 * database calls, NO LLM calls. The LLM is a separate, server-side
 * service that receives ONLY narrative_raw (see
 * rewriteNarrativeStub); it never receives amounts, UTRs,
 * beneficiary data, statutory mappings, or other case fields.
 *
 * HARD RULES (enforced here, not just documented):
 *  - Structured fields populate deterministically from the
 *    validated case record. Nothing is invented: a missing field
 *    stays a visible [TO BE FILLED] placeholder and blocks
 *    "ready for filing".
 *  - it_act_sections is NEVER inserted into any document
 *    (FLAG F1 — unverified). The templates have no slot for it.
 *  - Acknowledgement / reference numbers stay blank until the
 *    user supplies them after filing.
 *  - No document promises recovery, a hold, or a refund.
 *  - ombudsman_escalation and npci_dispute_draft are GATED
 *    (FLAG F3): generateGated() runs checkRbIosEligibility()
 *    and throws GATED_CHANNEL with the unmet gates when
 *    ineligible. npci_dispute_draft is the UPI HELP in-app
 *    draft (pending/failed/merchant only) — never a fraud filing.
 *  - Every saved edit increments content_version by 1, and the
 *    pre-edit content is returned as a history entry (FLAG F8c:
 *    the SQL has no history table, so the API layer keeps
 *    history until the schema owner adds one).
 */

import { checkRbIosEligibility } from './cases.ts';
import type { RbIosInput } from './cases.ts';

export type DocumentType =
  | 'bank_complaint_letter'
  | 'ncrp_draft'
  | 'helpline_talking_points'
  | 'ombudsman_escalation'
  | 'npci_dispute_draft';

export const STANDARD_DOCUMENT_TYPES: DocumentType[] = [
  'bank_complaint_letter',
  'ncrp_draft',
  'helpline_talking_points',
];

/** Gated types — never generated without the eligibility check. */
export const GATED_DOCUMENT_TYPES: DocumentType[] = [
  'ombudsman_escalation',
  'npci_dispute_draft',
];

export class DocumentError extends Error {
  code: 'VALIDATION_ERROR' | 'GATED_CHANNEL' | 'FORBIDDEN';
  unmet_gates?: string[];
  missing_fields?: string[];
  constructor(
    code: DocumentError['code'],
    message: string,
    opts: { unmet_gates?: string[]; missing_fields?: string[] } = {},
  ) {
    super(message);
    this.name = 'DocumentError';
    this.code = code;
    this.unmet_gates = opts.unmet_gates;
    this.missing_fields = opts.missing_fields;
  }
}

/** Only the fields a template is allowed to use. No UTR/beneficiary/statute fields reach the LLM. */
export interface CaseFacts {
  case_number: string;
  user_name: string | null;
  phone_number: string;
  bank_name: string | null;
  account_last4: string | null; // last 4 only, never a full number
  fraud_category_display_name: string;
  amount_lost: string; // decimal string, e.g. "12500.00"
  currency: string;
  transaction_datetime: Date | string | null;
  /** Acknowledgement numbers stay blank until the user files. */
  bank_reference_number?: string | null;
  ncrp_reference_number?: string | null;
}

export interface GeneratedDocument {
  document_type: DocumentType;
  content: string;
  content_version: number;
  generated_by_ai: boolean;
  /** Fields that are still blank and block "ready for filing". */
  missing_fields: string[];
}

function fmtDate(d: Date | string | null): string {
  if (!d) return '[TO BE FILLED — transaction date]';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '[TO BE FILLED — transaction date]';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

function fmtAmount(facts: CaseFacts): string {
  return `${facts.currency} ${facts.amount_lost}`;
}

/**
 * Narrative rewrite stub. The production LLM service receives
 * ONLY narrative_raw and must: preserve the original factual
 * meaning, organise events chronologically, improve grammar and
 * clarity, and NEVER invent information, dates, names, amounts,
 * or legal assertions. Until an LLM provider is connected, the
 * narrative is returned unchanged and generated_by_ai is false.
 * This function deliberately takes a single string — it cannot
 * receive structured fields, by construction.
 */
export function rewriteNarrativeStub(narrativeRaw: string): { text: string; generated_by_ai: boolean } {
  const text = narrativeRaw.trim().replace(/[ \t]+/g, ' ');
  return { text, generated_by_ai: false };
}

function bankComplaintLetter(facts: CaseFacts, narrative: string): GeneratedDocument {
  const missing: string[] = [];
  if (!facts.bank_name) missing.push('bank_name');
  if (!facts.bank_reference_number) missing.push('bank_reference_number (fill in after filing)');
  const content = [
    `To,`,
    `The Branch Manager / Grievance Officer,`,
    facts.bank_name ?? '[TO BE FILLED — bank name]',
    ``,
    `Subject: Complaint regarding unauthorised / fraudulent transaction of ${fmtAmount(facts)} — Case ${facts.case_number}`,
    ``,
    `Dear Sir / Madam,`,
    ``,
    `I, ${facts.user_name ?? '[TO BE FILLED — full name]'}, holder of the account ending ${facts.account_last4 ?? '[TO BE FILLED — last 4 digits]'} with your bank, wish to report a fraudulent transaction.`,
    ``,
    `Details of the transaction:`,
    `- Amount: ${fmtAmount(facts)}`,
    `- Date: ${fmtDate(facts.transaction_datetime)}`,
    `- Category: ${facts.fraud_category_display_name}`,
    `- Bank complaint reference: ${facts.bank_reference_number ?? '[TO BE FILLED — fill in after filing]'}`,
    ``,
    `What happened, in my own words:`,
    narrative,
    ``,
    `I request you to register this complaint, block any further unauthorised transactions on my account, and share a written acknowledgement with a complaint / ticket number. I have also reported this incident on the National Cyber Crime Reporting Portal / helpline 1930.`,
    ``,
    `I understand that registering a complaint does not guarantee recovery of the amount. I request the complaint to be handled under your grievance redressal process and the applicable RBI guidelines.`,
    ``,
    `Yours faithfully,`,
    facts.user_name ?? '[TO BE FILLED — full name]',
    `Mobile: ${facts.phone_number}`,
    `Case: ${facts.case_number}`,
  ].join('\n');
  return { document_type: 'bank_complaint_letter', content, content_version: 1, generated_by_ai: false, missing_fields: missing };
}

function ncrpDraft(facts: CaseFacts, narrative: string): GeneratedDocument {
  const missing: string[] = [];
  if (!facts.ncrp_reference_number) missing.push('ncrp_reference_number (fill in after filing on cybercrime.gov.in)');
  const content = [
    `NATIONAL CYBER CRIME REPORTING PORTAL — COMPLAINT DRAFT`,
    `Case ${facts.case_number} (prepare this text, then file it yourself on https://www.cybercrime.gov.in — CaseSaathi does not file complaints on your behalf.)`,
    ``,
    `Category: ${facts.fraud_category_display_name}`,
    `Amount involved: ${fmtAmount(facts)}`,
    `Date of transaction: ${fmtDate(facts.transaction_datetime)}`,
    `Bank: ${facts.bank_name ?? '[TO BE FILLED — bank name]'}`,
    `Portal acknowledgement number: ${facts.ncrp_reference_number ?? '[TO BE FILLED — fill in after filing]'}`,
    ``,
    `Description of the incident:`,
    narrative,
    ``,
    `Note: a portal complaint is a report that is routed to the concerned police authority. Keep the acknowledgement number safe — you will need it to track the complaint on the portal and for any later grievance (including an RBI Ombudsman complaint, which has its own separate eligibility conditions).`,
  ].join('\n');
  return { document_type: 'ncrp_draft', content, content_version: 1, generated_by_ai: false, missing_fields: missing };
}

function helplineTalkingPoints(facts: CaseFacts, narrative: string): GeneratedDocument {
  const content = [
    `CALL 1930 — TALKING POINTS (National Cyber Crime Helpline, toll-free, 24x7)`,
    `Case ${facts.case_number}`,
    ``,
    `Before you call, keep these ready:`,
    `- Your bank account number (do not share your OTP, PIN or full credentials with anyone — the helpline will never ask for them).`,
    `- The transaction reference (UTR), if you have it.`,
    `- The suspect's details, if known (phone number, UPI ID).`,
    ``,
    `Say this:`,
    `1. "I want to report a financial cyber fraud of ${fmtAmount(facts)} that happened on ${fmtDate(facts.transaction_datetime)}."`,
    `2. "The fraud type was: ${facts.fraud_category_display_name}."`,
    `3. Describe what happened, briefly:`,
    narrative,
    ``,
    `After the call:`,
    `- Note down the acknowledgement number you are given and save it in this case.`,
    `- Complete the complaint on https://www.cybercrime.gov.in if asked to.`,
    `- Contact your bank as well — the helpline report does not replace a bank complaint.`,
    ``,
    `If anyone asks for your OTP, PIN, or asks you to install an app or transfer money to "reverse" the fraud, hang up — that is itself a scam.`,
  ].join('\n');
  return { document_type: 'helpline_talking_points', content, content_version: 1, generated_by_ai: false, missing_fields: [] };
}

/** Generate the three standard documents. Gated types are rejected here — use generateGated(). */
export function generateStandardDocuments(
  facts: CaseFacts,
  narrativeRaw: string,
  documentTypes: DocumentType[] = STANDARD_DOCUMENT_TYPES,
): GeneratedDocument[] {
  const gated = documentTypes.filter((t) => (GATED_DOCUMENT_TYPES as DocumentType[]).includes(t));
  if (gated.length > 0) {
    throw new DocumentError(
      'GATED_CHANNEL',
      `Document type(s) ${gated.join(', ')} are gated. Use the eligibility check first.`,
      { unmet_gates: ['Run the RB-IOS eligibility check before generating a gated document.'] },
    );
  }
  const { text: narrative } = rewriteNarrativeStub(narrativeRaw);
  return documentTypes.map((type) => {
    if (type === 'bank_complaint_letter') return bankComplaintLetter(facts, narrative);
    if (type === 'ncrp_draft') return ncrpDraft(facts, narrative);
    return helplineTalkingPoints(facts, narrative);
  });
}

/**
 * Generate a gated document (ombudsman_escalation / npci_dispute_draft).
 * Runs the RB-IOS eligibility checklist first; throws GATED_CHANNEL
 * with the unmet gates when ineligible. The npci_dispute_draft is
 * the UPI HELP in-app draft (pending/failed/merchant only) — it is
 * not a fraud filing (FLAG F2).
 */
export function generateGatedDocument(
  documentType: 'ombudsman_escalation' | 'npci_dispute_draft',
  facts: CaseFacts,
  narrativeRaw: string,
  rbIos: RbIosInput,
  nowMs: number = Date.now(),
): GeneratedDocument {
  const check = checkRbIosEligibility(rbIos, nowMs);
  if (!check.eligible) {
    throw new DocumentError(
      'GATED_CHANNEL',
      `This document is locked until the eligibility gates pass.`,
      { unmet_gates: check.unmet_gates },
    );
  }
  const { text: narrative } = rewriteNarrativeStub(narrativeRaw);
  const windowNote = check.window_closes_at
    ? `RBI Ombudsman filing window closes ${check.window_closes_at.toISOString().slice(0, 10)}.`
    : '';
  if (documentType === 'ombudsman_escalation') {
    const content = [
      `RESERVE BANK — INTEGRATED OMBUDSMAN SCHEME (RB-IOS), 2026 — COMPLAINT DRAFT`,
      `Case ${facts.case_number} (prepare this text, then file it yourself on https://cms.rbi.org.in — CaseSaathi does not file complaints on your behalf.)`,
      ``,
      `This draft was unlocked only after the four eligibility gates passed: covered entity, bank-first complaint with proof, waiting period / unsatisfactory reply, and the 90-day window. ${windowNote}`,
      ``,
      `Regulated entity: ${facts.bank_name ?? '[TO BE FILLED — entity name]'}`,
      `Bank complaint reference: ${facts.bank_reference_number ?? '[TO BE FILLED — fill in from your bank complaint]'}`,
      `Amount involved: ${fmtAmount(facts)}`,
      `Date of transaction: ${fmtDate(facts.transaction_datetime)}`,
      ``,
      `Facts of the complaint:`,
      narrative,
      ``,
      `Relief sought: [TO BE FILLED — state what you are asking for, in your own words.]`,
      ``,
      `Note: filing under RB-IOS is free. Do not pay any third party to file it for you.`,
    ].join('\n');
    return { document_type: 'ombudsman_escalation', content, content_version: 1, generated_by_ai: false, missing_fields: facts.bank_reference_number ? [] : ['bank_reference_number (fill in from your bank complaint)'] };
  }
  const content = [
    `UPI HELP (IN-APP) — DISPUTE NOTE`,
    `Case ${facts.case_number}`,
    ``,
    `This note is for UPI HELP inside your UPI app, for a pending / failed transaction or a merchant service issue only. It is NOT a fraud complaint — for fraud, contact your bank (see the bank complaint letter).`,
    ``,
    `Amount: ${fmtAmount(facts)} | Date: ${fmtDate(facts.transaction_datetime)} | Category: ${facts.fraud_category_display_name}`,
    ``,
    narrative,
  ].join('\n');
  return { document_type: 'npci_dispute_draft', content, content_version: 1, generated_by_ai: false, missing_fields: [] };
}

/** History entry kept by the API layer on every edit (FLAG F8c — no history table in the SQL). */
export interface DocumentHistoryEntry {
  document_type: DocumentType;
  previous_version: number;
  previous_content: string;
  edited_at: string; // ISO timestamp
}

/**
 * Save an edit: increments content_version by 1 and returns the
 * history entry for the pre-edit content. The caller persists
 * both the new document row and the history entry.
 */
export function editDocument(
  doc: GeneratedDocument,
  newContent: string,
  editedAt: Date = new Date(),
): { document: GeneratedDocument; history: DocumentHistoryEntry } {
  if (typeof newContent !== 'string' || newContent.trim() === '') {
    throw new DocumentError('VALIDATION_ERROR', 'Document content cannot be empty.');
  }
  const history: DocumentHistoryEntry = {
    document_type: doc.document_type,
    previous_version: doc.content_version,
    previous_content: doc.content,
    edited_at: editedAt.toISOString(),
  };
  return {
    document: { ...doc, content: newContent, content_version: doc.content_version + 1 },
    history,
  };
}

/**
 * A document may be marked ready for filing only when every
 * mandatory placeholder is filled. Returns the missing fields;
 * empty means ready.
 */
export function missingFieldsForFiling(doc: GeneratedDocument): string[] {
  const missing = [...doc.missing_fields];
  if (doc.content.includes('[TO BE FILLED')) {
    missing.push('unfilled [TO BE FILLED] placeholders in the document text');
  }
  return [...new Set(missing)];
}
