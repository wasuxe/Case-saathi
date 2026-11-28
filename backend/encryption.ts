/**
 * CaseSaathi — Application-layer encryption (AES-256-GCM)
 *
 * FLAG F5 (DATABASE_DESIGN.md): fraud_cases.utr_reference,
 * beneficiary_upi_id, beneficiary_account and
 * bank_accounts.account_last4 MUST be encrypted at the
 * application layer before storage. The SQL stores them as
 * plain VARCHAR — the database does NOT encrypt them.
 *
 * FLAG F9 — NEW IN PHASE 2 (schema gap, found while writing
 * this module and CONFIRMED by the Phase 2 smoke test):
 * an AES-256-GCM envelope (JSON: version, IV, ciphertext, auth
 * tag) is ~110–200 characters even for a short value. It does
 * NOT fit ANY of the SQL column widths:
 *   utr_reference        VARCHAR(50)   — envelope ~110 chars
 *   beneficiary_upi_id   VARCHAR(100)  — envelope 112 chars for
 *     a 15-char UPI ID (measured in the smoke test)
 *   beneficiary_account  VARCHAR(50)   — envelope too long
 *   account_last4        VARCHAR(4)    — envelope far too long
 * Consequence: encrypting into these columns as-is WILL fail.
 * A follow-up migration must widen these columns (e.g. TEXT)
 * or store ciphertext in a companion store. This module
 * REFUSES to silently truncate: fitsColumn() must be checked
 * by callers, and encryptField() throws ColumnTooSmall when the
 * envelope exceeds the target column. Do NOT "fix" this by
 * shortening the IV/tag — that would weaken the crypto.
 *
 * Key handling: the 32-byte key comes ONLY from the server-side
 * environment variable CASESAATHI_ENCRYPTION_KEY (base64).
 * It is never hardcoded, never logged, never sent to the
 * browser, never placed in a NEXT_PUBLIC variable. A missing
 * or malformed key is a startup failure, not a fallback to
 * plaintext. No key rotation history is kept in this module;
 * versioned metadata (v: 1) lets a future rotation add v: 2.
 *
 * This module has NO database dependency and imports nothing
 * except node:crypto. It is pure and unit-testable.
 */

import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';

export const ENCRYPTION_KEY_ENV = 'CASESAATHI_ENCRYPTION_KEY';
const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12; // 96-bit IV, recommended for GCM
const KEY_BYTES = 32; // 256-bit key
const ENVELOPE_VERSION = 1;

/** SQL column widths (characters) for the encrypted fields. */
export const COLUMN_WIDTHS = {
  utr_reference: 50,
  beneficiary_upi_id: 100,
  beneficiary_account: 50,
  account_last4: 4,
} as const;

export type EncryptedField = keyof typeof COLUMN_WIDTHS;

export interface EncryptionEnvelope {
  v: number; // envelope version — bump on key/algorithm rotation
  alg: 'aes-256-gcm';
  iv: string; // base64, 12 random bytes
  ct: string; // base64 ciphertext
  tag: string; // base64 GCM auth tag (16 bytes)
}

export class EncryptionError extends Error {
  code: 'KEY_MISSING' | 'KEY_INVALID' | 'COLUMN_TOO_SMALL' | 'DECRYPT_FAILED' | 'ENVELOPE_INVALID';
  constructor(
    code: EncryptionError['code'],
    message: string,
  ) {
    super(message);
    this.name = 'EncryptionError';
    this.code = code;
  }
}

/**
 * Load and validate the encryption key from the environment.
 * Throws KEY_MISSING / KEY_INVALID. Never returns a default.
 */
export function loadEncryptionKey(env: NodeJS.ProcessEnv = process.env): Buffer {
  const raw = env[ENCRYPTION_KEY_ENV];
  if (!raw) {
    throw new EncryptionError(
      'KEY_MISSING',
      `Encryption key missing: set ${ENCRYPTION_KEY_ENV} (base64, 32 bytes) server-side. Refusing to store sensitive fields in plaintext.`,
    );
  }
  let key: Buffer;
  try {
    key = Buffer.from(raw, 'base64');
  } catch {
    throw new EncryptionError('KEY_INVALID', `${ENCRYPTION_KEY_ENV} is not valid base64.`);
  }
  if (key.length !== KEY_BYTES) {
    throw new EncryptionError(
      'KEY_INVALID',
      `${ENCRYPTION_KEY_ENV} must decode to exactly 32 bytes (AES-256); got ${key.length}.`,
    );
  }
  return key;
}

/** Serialise an envelope to the string stored in the VARCHAR column. */
export function serialiseEnvelope(envelope: EncryptionEnvelope): string {
  return JSON.stringify(envelope);
}

/** Parse a stored envelope string. Throws ENVELOPE_INVALID on bad input. */
export function parseEnvelope(stored: string): EncryptionEnvelope {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    throw new EncryptionError('ENVELOPE_INVALID', 'Stored value is not a valid encryption envelope.');
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    (parsed as EncryptionEnvelope).v !== ENVELOPE_VERSION ||
    (parsed as EncryptionEnvelope).alg !== ALGORITHM ||
    typeof (parsed as EncryptionEnvelope).iv !== 'string' ||
    typeof (parsed as EncryptionEnvelope).ct !== 'string' ||
    typeof (parsed as EncryptionEnvelope).tag !== 'string'
  ) {
    throw new EncryptionError('ENVELOPE_INVALID', 'Stored envelope has an unknown version or missing fields.');
  }
  return parsed as EncryptionEnvelope;
}

/**
 * Does the envelope for `plaintext` fit the SQL column for `field`?
 * FLAG F9: for ALL FOUR encrypted fields the answer is NO
 * (measured in the Phase 2 smoke test: a 15-char UPI ID
 * produces a 112-char envelope). Callers must handle that
 * (follow-up migration to widen the columns) instead of
 * truncating. encryptField() throws COLUMN_TOO_SMALL.
 */
export function fitsColumn(field: EncryptedField, plaintext: string, key: Buffer): boolean {
  return serialiseEnvelope(encryptEnvelope(plaintext, key)).length <= COLUMN_WIDTHS[field];
}

/** Encrypt to an envelope object (no column check — use encryptField for storage). */
export function encryptEnvelope(plaintext: string, key: Buffer): EncryptionEnvelope {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return {
    v: ENVELOPE_VERSION,
    alg: ALGORITHM,
    iv: iv.toString('base64'),
    ct: ct.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  };
}

/**
 * Encrypt a field value for storage in `field`'s column.
 * Throws COLUMN_TOO_SMALL (FLAG F9) rather than truncating.
 * Empty/null input returns null — the SQL columns are nullable,
 * and "no value" must stay distinguishable from an encrypted value.
 */
export function encryptField(
  field: EncryptedField,
  plaintext: string | null | undefined,
  key: Buffer,
): string | null {
  if (plaintext === null || plaintext === undefined || plaintext === '') return null;
  const serialised = serialiseEnvelope(encryptEnvelope(plaintext, key));
  if (serialised.length > COLUMN_WIDTHS[field]) {
    throw new EncryptionError(
      'COLUMN_TOO_SMALL',
      `FLAG F9: encrypted ${field} is ${serialised.length} chars but column allows ${COLUMN_WIDTHS[field]}. Widen the column (follow-up migration) — refusing to truncate ciphertext.`,
    );
  }
  return serialised;
}

/** Decrypt a stored envelope string. Throws DECRYPT_FAILED on tampering/wrong key. */
export function decryptField(stored: string | null | undefined, key: Buffer): string | null {
  if (stored === null || stored === undefined || stored === '') return null;
  const envelope = parseEnvelope(stored);
  try {
    const decipher = createDecipheriv(
      ALGORITHM,
      key,
      Buffer.from(envelope.iv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(envelope.ct, 'base64')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    throw new EncryptionError(
      'DECRYPT_FAILED',
      'Decryption failed: wrong key or tampered ciphertext. The value is not returned.',
    );
  }
}

/** Constant-time equality for non-secret comparison use (e.g. token hashes). */
export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/**
 * Redact a sensitive value for logs / error messages.
 * NEVER log a UTR, beneficiary identifier, or account fragment.
 * Use this everywhere a value might reach a log line.
 */
export function redact(value: string | null | undefined): string {
  if (!value) return '[empty]';
  return '[redacted]';
}
