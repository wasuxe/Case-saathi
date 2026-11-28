# security-privacy-engineering

## Purpose

Protect a sensitive-data application that handles fraud victims' financial identifiers, narratives, and evidence. Define the threat model, encryption, access-control, logging, and secret-handling rules that every other skill and agent must follow, and review every feature against them before acceptance.

## When it should be invoked

- Before designing or changing authentication, session handling, encryption, storage, uploads, logging, or audit trails.
- Before any API route, data model, or sync design is accepted.
- Before any credential, key, or token is introduced (including in a demo).
- At every phase acceptance review (Phase 8 security audit, and each earlier phase's security-implications section).

## Technical rules

- **Threat model first.** Maintain `docs/SECURITY_THREAT_MODEL.md`: assets (UTR, beneficiary identifiers, account_last4, narratives, evidence files, OTPs, session tokens), threat actors, attack surfaces (client, API, storage, sync, logs, third-party LLM), and mitigations. No feature ships without a threat-model entry.
- **Encryption.** Application-layer authenticated encryption for UTR and beneficiary information, and for account_last4 as required: AES-256-GCM or a documented equivalent, with versioned encryption metadata and secure environment key management. Key rotation must be possible without re-encrypting blindly — record the key version with every ciphertext.
- **Never store full bank account numbers.** Last four digits only, encrypted as required above.
- **Access control.** Field-level access control: a user may access only their own cases, documents, evidence, and reminders. Every API route must enforce ownership server-side; client-side checks are not access control. Test cross-user access and IDOR on every route.
- **Validation.** Strict server-side validation on every API input; reject unknown fields; validate file types and sizes server-side (never trust client MIME types); structured error handling that never leaks internals.
- **Authentication.** Phone + OTP with rate limiting (per phone number and per IP), OTP expiry, resend limits, abuse protection. No sensitive authentication data logged. Sessions: secure, HttpOnly, SameSite cookies or equivalent; explicit expiry; revocation on logout and on password/credential change.
- **CSRF** protections where applicable (state-changing routes).
- **Evidence storage.** Private storage only (private Firebase Storage / AWS S3 in production; the artifact's own private storage in the demo). Signed upload/download URLs with short expiry. No public URLs for evidence. No authenticated case API responses in a public service-worker cache.
- **Secrets.** Never expose API secrets to the browser. Never place secrets in `NEXT_PUBLIC` environment variables. Never paste a key or token in chat, code, docs, or screenshots. Keys live only as server-side secrets / environment variables. A pasted key is treated as compromised: revoke/rotate it.
- **Logging.** Audit log records relevant events (case created, document generated/edited, channel marked submitted, reminder sent, login, access denied) **without copying sensitive field contents**. Never log UTRs, beneficiary identifiers, account information, OTPs, or authentication secrets. Redact sensitive data from all logs, error reports, and analytics.
- **Retention and deletion.** Documented retention and account-deletion procedures: what is deleted, what is retained (and why), and how deletion propagates to backups, storage, and the audit log (audit metadata retained, contents never).
- **Dependencies.** Vulnerability checks on every release; no known-critical dependency ships unaddressed or undocumented.
- **Offline honesty.** Do not describe browser-side storage (IndexedDB/localStorage) as fully secure without a documented encryption and threat model.

## Required inputs

- The feature or change under review (code, design, or contract).
- The data it touches (field names and sensitivity).
- The threat-model section it affects.

## Expected outputs

- A security review verdict: pass, pass with conditions (listed), or block (with the specific rule violated).
- Threat-model updates for new assets or surfaces.
- Concrete fixes (not vague advice) for each finding, with the file/route to change.

## Validation criteria

- No sensitive field is stored, transmitted, or logged in plaintext where encryption is required.
- Every route enforces ownership server-side (verified by a cross-user test, not by reading code alone).
- No secret appears in client code, docs, logs, or chat history.
- Audit log contains events but no sensitive contents.
- Upload validation rejects disallowed types/sizes server-side.

## Things it must never do

- Never approve a feature that stores a full account number, logs a UTR/OTP/secret, or exposes a secret to the browser.
- Never treat compilation, a UI render, or a code read as proof of security — tests (cross-user, IDOR, upload, abuse) must run.
- Never invent an encryption scheme; use AES-256-GCM or a documented, reviewed equivalent.
- Never weaken a rule for demo convenience (e.g. logging a UTR "just for debugging").
