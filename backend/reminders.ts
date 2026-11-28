/**
 * CaseSaathi — Reminder engine (Module 07/09)
 *
 * Contract: docs/API_CONTRACTS.md §10. Pure date + dedupe logic;
 * NO database calls, NO scheduler, NO notification provider.
 * The daily scheduler job calls these functions, then persists
 * via Prisma and sends via the (TBD) Web Push provider.
 *
 * LABELLING RULE (the SQL has no reminder_type column — FLAG F8d):
 *  - 7 / 3 / 10-day defaults are PRODUCT follow-up
 *    recommendations. They are NEVER presented as regulatory
 *    deadlines. Copy: "CaseSaathi suggests checking…".
 *  - Only the RB-IOS 30/90-day window derives from a verified
 *    regulatory timeline (RBI FAQ Q17, S9) and is labelled the
 *    "RBI Ombudsman admissibility window". It is a window for
 *    filing, not a deadline to recover money.
 *  - bank_directory.avg_resolution_days is NEVER used as a
 *    deadline (FLAG F4).
 *
 * DUPLICATE PREVENTION (FLAG F8b — no unique key in the SQL):
 * an identical pending reminder (same case + channel + remind_at
 * within 1 hour) is a CONFLICT. Mark sent ONLY after provider
 * acknowledgement, with retry backoff 1h → 6h → 24h, max 3 retries.
 */

export type ReminderKind = 'product_follow_up' | 'regulatory_window';
export type ReminderChannel = 'bank' | 'npci' | 'ncrp' | 'helpline_1930' | 'ombudsman';
export type ReminderStatus = 'pending' | 'sent' | 'dismissed' | 'cancelled';

export interface Reminder {
  id?: string;
  case_id: string;
  channel_id?: string | null;
  channel?: ReminderChannel;
  remind_at: Date;
  message: string;
  status: ReminderStatus;
  /** App-layer label — NOT a DB column (FLAG F8d). */
  reminder_type: ReminderKind;
}

export class ReminderError extends Error {
  code: 'CONFLICT' | 'VALIDATION_ERROR';
  constructor(code: ReminderError['code'], message: string) {
    super(message);
    this.name = 'ReminderError';
    this.code = code;
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Product follow-up defaults (days after filing). Product recommendations, NOT deadlines. */
export const PRODUCT_FOLLOW_UP_DAYS: Record<Exclude<ReminderChannel, 'ombudsman'>, number> = {
  bank: 7,
  npci: 3, // UPI HELP in-app status check (pending/failed/merchant only — FLAG F2)
  ncrp: 10, // cybercrime complaint status review
  helpline_1930: 10, // same review cadence as the portal track
};

export const PRODUCT_FOLLOW_UP_COPY: Record<Exclude<ReminderChannel, 'ombudsman'>, string> = {
  bank: 'CaseSaathi suggests checking with your bank about your complaint.',
  npci: 'CaseSaathi suggests checking the status in your UPI app.',
  ncrp: 'CaseSaathi suggests reviewing your cybercrime complaint status on the portal.',
  helpline_1930: 'CaseSaathi suggests reviewing your cybercrime complaint status — call 1930 only if you have new information to add.',
};

/**
 * Product follow-up reminders for a channel filing.
 * remind_at = filed_at + default days. The message always uses
 * the "suggests" wording — never "you must" / "deadline".
 */
export function productFollowUpReminder(
  case_id: string,
  channel: Exclude<ReminderChannel, 'ombudsman'>,
  filed_at: Date | string,
  channel_id?: string | null,
): Reminder {
  const filed = new Date(filed_at);
  if (Number.isNaN(filed.getTime())) {
    throw new ReminderError('VALIDATION_ERROR', 'filed_at is not a valid date.');
  }
  return {
    case_id,
    channel_id: channel_id ?? null,
    channel,
    remind_at: new Date(filed.getTime() + PRODUCT_FOLLOW_UP_DAYS[channel] * DAY_MS),
    message: PRODUCT_FOLLOW_UP_COPY[channel],
    status: 'pending',
    reminder_type: 'product_follow_up',
  };
}

/**
 * RB-IOS admissibility window (RBI FAQ Q17, S9).
 * Opens: bank complaint date + 30 days (or the longer RBI/NPCI/
 * Card Network timeline, whichever is higher).
 * Closes: 90 days after that timeline expires or the last
 * communication from the entity, whichever is later.
 * Returns two regulatory_window reminders (open + close).
 * These are the ONLY reminders derived from a verified rule.
 */
export function rbIosWindowReminders(
  case_id: string,
  bank_complaint_received_at: Date | string,
  opts: { longer_timeline_days?: number | null; last_communication_at?: Date | string | null } = {},
): Reminder[] {
  const received = new Date(bank_complaint_received_at);
  if (Number.isNaN(received.getTime())) {
    throw new ReminderError('VALIDATION_ERROR', 'bank complaint date is not a valid date.');
  }
  const waitDays = Math.max(30, opts.longer_timeline_days ?? 0);
  const opensAt = new Date(received.getTime() + waitDays * DAY_MS);
  const lastComm = opts.last_communication_at ? new Date(opts.last_communication_at) : null;
  const anchorMs = Math.max(
    opensAt.getTime(),
    lastComm && !Number.isNaN(lastComm.getTime()) ? lastComm.getTime() : 0,
  );
  const closesAt = new Date(anchorMs + 90 * DAY_MS);
  return [
    {
      case_id,
      channel: 'ombudsman',
      remind_at: opensAt,
      message:
        'RBI Ombudsman admissibility window opens — check the four eligibility gates before filing. This is a filing window, not a promise of recovery.',
      status: 'pending',
      reminder_type: 'regulatory_window',
    },
    {
      case_id,
      channel: 'ombudsman',
      remind_at: closesAt,
      message:
        'RBI Ombudsman window closes on this date — file before then if eligible. Check the four gates first.',
      status: 'pending',
      reminder_type: 'regulatory_window',
    },
  ];
}

/**
 * Duplicate prevention (FLAG F8b). An identical pending reminder
 * — same case + same channel + remind_at within 1 hour — is a
 * CONFLICT. The scheduler must call this before inserting.
 */
export function assertNoDuplicateReminder(existing: Reminder[], candidate: Reminder): void {
  const clash = existing.find(
    (r) =>
      r.case_id === candidate.case_id &&
      r.status === 'pending' &&
      (r.channel ?? null) === (candidate.channel ?? null) &&
      Math.abs(r.remind_at.getTime() - candidate.remind_at.getTime()) < 60 * 60 * 1000,
  );
  if (clash) {
    throw new ReminderError(
      'CONFLICT',
      'A reminder for this case and channel is already scheduled around that time.',
    );
  }
}

/** Due reminders for the daily job: pending, remind_at <= now, not dismissed/cancelled. */
export function dueReminders(reminders: Reminder[], nowMs: number = Date.now()): Reminder[] {
  return reminders
    .filter((r) => r.status === 'pending' && r.remind_at.getTime() <= nowMs)
    .sort((a, b) => a.remind_at.getTime() - b.remind_at.getTime());
}

/**
 * Mark sent ONLY after provider acknowledgement. The scheduler
 * must pass providerAck=true only when the push provider
 * confirmed delivery. Never mark sent on "attempted".
 */
export function markSentIfAcknowledged(
  reminder: Reminder,
  providerAcknowledged: boolean,
): Reminder {
  if (!providerAcknowledged) return reminder;
  if (reminder.status !== 'pending') return reminder;
  return { ...reminder, status: 'sent' };
}

/** Retry backoff after a failed send: 1h, then 6h, then 24h; max 3 retries. */
export const RETRY_BACKOFF_MS = [60 * 60 * 1000, 6 * 60 * 60 * 1000, 24 * 60 * 60 * 1000];

export function nextRetryAt(failedAt: Date | string, attemptNumber: number): Date | null {
  // attemptNumber is 1-based: 1st failure -> 1h, 2nd -> 6h, 3rd -> 24h, 4th -> give up.
  if (attemptNumber < 1 || attemptNumber > RETRY_BACKOFF_MS.length) return null;
  return new Date(new Date(failedAt).getTime() + RETRY_BACKOFF_MS[attemptNumber - 1]);
}
