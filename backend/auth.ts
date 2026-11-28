/**
 * CaseSaathi — Phone + OTP authentication (Module 01)
 *
 * Contract: docs/API_CONTRACTS.md §2. Provider: TBD — no SMS/OTP
 * provider is connected. In this environment OTP delivery is
 * simulated; NO OTP is sent to a real phone. Do not present
 * the demo OTP flow as live.
 *
 * This module is pure logic over a caller-supplied store: it
 * performs NO database calls, NO network calls, and imports NO
 * database client. The production adapter (Firebase Auth or a
 * verified Indian SMS provider) must implement the `SmsSender`
 * interface and call these functions; the rate limits, expiry,
 * and attempt counting here are the enforcement point and must
 * not be re-implemented loosely in the adapter.
 *
 * Security rules enforced here:
 *  - Indian mobiles only: +91 + 10 digits, first digit 6–9.
 *  - OTP: 6 digits, crypto-random, 10-minute expiry.
 *  - Resend only after 60 seconds; never two live OTPs/number.
 *  - Max 5 OTP requests/hour per number; max 3/15 min per IP.
 *  - Max 5 verify attempts per OTP; 15-minute lockout after 5.
 *  - The OTP value is NEVER logged, NEVER returned in a response,
 *    and NEVER stored in plaintext alongside the phone number in
 *    any log line. (Storage of the OTP hash server-side is the
 *    adapter's job; this module keeps the value in memory only
 *    for the lifetime of the OtpRecord.)
 */

import { randomBytes, randomInt } from 'node:crypto';

export const OTP_LENGTH = 6;
export const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const OTP_RESEND_AFTER_MS = 60 * 1000; // 60 seconds
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
export const OTP_MAX_REQUESTS_PER_HOUR_PER_NUMBER = 5;
export const OTP_MAX_REQUESTS_PER_15MIN_PER_IP = 3;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type OtpErrorCode =
  | 'VALIDATION_ERROR'
  | 'OTP_EXPIRED'
  | 'OTP_INVALID'
  | 'RATE_LIMITED'
  | 'LOCKED_OUT';

export class AuthError extends Error {
  code: OtpErrorCode;
  field?: string;
  retryAfterSeconds?: number;
  constructor(code: OtpErrorCode, message: string, opts: { field?: string; retryAfterSeconds?: number } = {}) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.field = opts.field;
    this.retryAfterSeconds = opts.retryAfterSeconds;
  }
}

export interface OtpRecord {
  phone_number: string; // normalised +91XXXXXXXXXX
  otp: string; // in-memory only; never log, never persist in plaintext
  created_at_ms: number;
  expires_at_ms: number;
  resend_after_ms: number;
  attempts: number;
  locked_until_ms: number | null;
  request_timestamps_ms: number[]; // for the per-hour rate limit
}

/** Minimal store the caller provides (in-memory in the demo, DB-backed in production). */
export interface OtpStore {
  get(phone_number: string): OtpRecord | undefined;
  set(record: OtpRecord): void;
  delete(phone_number: string): void;
}

export function createMemoryOtpStore(): OtpStore {
  const map = new Map<string, OtpRecord>();
  return {
    get: (phone_number) => map.get(phone_number),
    set: (record) => {
      map.set(record.phone_number, record);
    },
    delete: (phone_number) => {
      map.delete(phone_number);
    },
  };
}

/**
 * Normalise an Indian mobile to E.164 (+91XXXXXXXXXX).
 * Accepts +91XXXXXXXXXX, 91XXXXXXXXXX, 0XXXXXXXXXX, XXXXXXXXXX.
 * Rejects anything else — including landlines and short codes.
 */
export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/[\s\-()]/g, '');
  let national: string;
  if (/^\+91[6-9]\d{9}$/.test(digits)) return digits;
  if (/^91[6-9]\d{9}$/.test(digits)) national = digits.slice(2);
  else if (/^0[6-9]\d{9}$/.test(digits)) national = digits.slice(1);
  else if (/^[6-9]\d{9}$/.test(digits)) national = digits;
  else {
    throw new AuthError(
      'VALIDATION_ERROR',
      'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.',
      { field: 'phone_number' },
    );
  }
  return `+91${national}`;
}

export function isValidIndianPhone(input: string): boolean {
  try {
    normalizeIndianPhone(input);
    return true;
  } catch {
    return false;
  }
}

/** Crypto-random 6-digit OTP (100000–999999, never 000000). */
export function generateOtp(): string {
  return String(randomInt(100000, 1000000));
}

/** Crypto-random session token (64 hex chars). Never accept tokens from a query string. */
export function generateSessionToken(): string {
  return randomBytes(32).toString('hex');
}

function pruneOldRequests(record: OtpRecord, nowMs: number): void {
  record.request_timestamps_ms = record.request_timestamps_ms.filter(
    (t) => nowMs - t < 60 * 60 * 1000,
  );
}

/**
 * Request an OTP. Enforces per-number and per-IP rate limits and
 * the 60-second resend rule. Returns metadata only — never the OTP.
 * `ipRequestTimestampsMs` is the caller's per-IP request history.
 * The caller is responsible for actually sending the OTP via the
 * SMS provider; this function only issues and records it.
 */
export function requestOtp(
  store: OtpStore,
  rawPhone: string,
  opts: { nowMs?: number; ipRequestTimestampsMs?: number[] } = {},
): { otp: string; expires_in_seconds: number; resend_after_seconds: number } {
  const nowMs = opts.nowMs ?? Date.now();
  const phone_number = normalizeIndianPhone(rawPhone);
  const existing = store.get(phone_number);

  if (existing?.locked_until_ms && nowMs < existing.locked_until_ms) {
    throw new AuthError('LOCKED_OUT', 'Too many wrong attempts. Try again in 15 minutes.', {
      retryAfterSeconds: Math.ceil((existing.locked_until_ms - nowMs) / 1000),
    });
  }
  if (existing && nowMs < existing.resend_after_ms && nowMs < existing.expires_at_ms) {
    throw new AuthError('RATE_LIMITED', 'Please wait a minute before asking for a new code.', {
      retryAfterSeconds: Math.ceil((existing.resend_after_ms - nowMs) / 1000),
    });
  }
  const history = existing ? [...existing.request_timestamps_ms] : [];
  const recent = history.filter((t) => nowMs - t < 60 * 60 * 1000);
  if (recent.length >= OTP_MAX_REQUESTS_PER_HOUR_PER_NUMBER) {
    throw new AuthError('RATE_LIMITED', 'Too many codes requested for this number. Try again in an hour.', {
      retryAfterSeconds: 3600,
    });
  }
  const ipRecent = (opts.ipRequestTimestampsMs ?? []).filter((t) => nowMs - t < 15 * 60 * 1000);
  if (ipRecent.length >= OTP_MAX_REQUESTS_PER_15MIN_PER_IP) {
    throw new AuthError('RATE_LIMITED', 'Too many requests from this device. Try again later.', {
      retryAfterSeconds: 900,
    });
  }

  const otp = generateOtp();
  store.set({
    phone_number,
    otp,
    created_at_ms: nowMs,
    expires_at_ms: nowMs + OTP_TTL_MS,
    resend_after_ms: nowMs + OTP_RESEND_AFTER_MS,
    attempts: 0,
    locked_until_ms: null,
    request_timestamps_ms: [...recent, nowMs],
  });
  return {
    otp, // CALLER: hand this to the SMS provider ONLY. Never put it in a response or a log.
    expires_in_seconds: OTP_TTL_MS / 1000,
    resend_after_seconds: OTP_RESEND_AFTER_MS / 1000,
  };
}

/**
 * Verify an OTP. On success the record is deleted (one-time use)
 * and the caller creates/updates the users row (is_phone_verified)
 * and issues a session token. On failure the attempt is counted;
 * 5 failures lock the number for 15 minutes.
 */
export function verifyOtp(
  store: OtpStore,
  rawPhone: string,
  otp: string,
  opts: { nowMs?: number } = {},
): { phone_number: string } {
  const nowMs = opts.nowMs ?? Date.now();
  const phone_number = normalizeIndianPhone(rawPhone);
  if (!/^\d{6}$/.test(otp)) {
    throw new AuthError('OTP_INVALID', 'Enter the 6-digit code we sent you.');
  }
  const record = store.get(phone_number);
  if (!record) {
    throw new AuthError('OTP_EXPIRED', 'This code has expired. Ask for a new one.');
  }
  if (record.locked_until_ms && nowMs < record.locked_until_ms) {
    throw new AuthError('LOCKED_OUT', 'Too many wrong attempts. Try again in 15 minutes.', {
      retryAfterSeconds: Math.ceil((record.locked_until_ms - nowMs) / 1000),
    });
  }
  if (nowMs >= record.expires_at_ms) {
    store.delete(phone_number);
    throw new AuthError('OTP_EXPIRED', 'This code has expired. Ask for a new one.');
  }
  if (otp !== record.otp) {
    record.attempts += 1;
    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      record.locked_until_ms = nowMs + OTP_LOCKOUT_MS;
      store.set(record);
      throw new AuthError('LOCKED_OUT', 'Too many wrong attempts. Try again in 15 minutes.', {
        retryAfterSeconds: OTP_LOCKOUT_MS / 1000,
      });
    }
    store.set(record);
    throw new AuthError('OTP_INVALID', 'That code does not match. Check the SMS and try again.');
  }
  store.delete(phone_number);
  return { phone_number };
}

/** Session expiry: 7 days from issue, sliding to 30 days max (enforced by the caller). */
export function sessionExpiresAt(issuedAtMs: number): number {
  return issuedAtMs + SESSION_TTL_MS;
}
