# CaseSaathi — Security Threat Model

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 2 — Database and Core Backend
**Date:** 29 November 2026 (IST)
**Status:** Design + Phase 2 code. No live system exists; no live SMS/OTP provider, LLM key, storage bucket, or scheduler is connected. Controls marked "implemented" are implemented in `backend/*.ts` (pure logic, no live DB). Controls marked "required" must be enforced by the API route layer / hosting before any live use.

## 1. What this protects

| Asset | Sensitivity | Where it lives |
|---|---|---|
| Phone number, full name, email (`users`) | Restricted (PII) | Postgres `users`; session token server-side |
| UTR, beneficiary UPI ID / account, account last-4 (`fraud_cases`, `bank_accounts`) | Restricted (financial identifiers) | Postgres as AES-256-GCM ciphertext (app layer) — **after FLAG F9 is resolved** |
| Incident narrative, generated documents (`fraud_cases`, `generated_documents`) | Confidential | Postgres; documents editable by owner only |
| Evidence files (screenshots, recordings, statements) | Confidential | Private object storage; signed URLs only |
| OTP codes, session tokens | Restricted (auth secrets) | In-memory / provider only; never logged, never in responses |
| Encryption key (`CASESAATHI_ENCRYPTION_KEY`) | Restricted (master secret) | Server-side environment only; never in code, chat, or `NEXT_PUBLIC` vars |
| Acknowledgement / reference numbers | Confidential | Postgres; owner-only |
| Audit log | Internal | Postgres; action + ids only, no sensitive contents |

Full bank account numbers are **never stored** anywhere in the system (SQL stores `account_last4` only; API validation rejects full numbers — `backend/cases.ts` `validateAccountLast4` / `rejectFullAccountNumber`).

## 2. Trust boundaries

1. **Browser / PWA ↔ API server.** All traffic over TLS. No secrets in client code or `NEXT_PUBLIC` variables. The client never sees the encryption key, OTP values, or other users' data.
2. **API server ↔ PostgreSQL.** Authenticated connection, least-privilege DB user, TLS where the host supports it. The DB does **not** encrypt sensitive columns — encryption is an app-layer obligation (FLAG F5).
3. **API server ↔ SMS/OTP provider (TBD).** OTP sent only via the provider; the app never returns an OTP in an API response.
4. **API server ↔ LLM provider (TBD).** The LLM receives **only** `narrative_raw` — never amounts, UTRs, beneficiary data, statutory mappings, or other case fields (`backend/documents.ts` `rewriteNarrativeStub` takes a single string by construction).
5. **API server ↔ object storage (TBD).** Private bucket; signed upload/download URLs with 15-minute expiry; validated types and sizes.
6. **API server ↔ notification provider (TBD).** Reminders marked `sent` only after provider acknowledgement.

## 3. Threats and controls

### T1 — Cross-user data access / IDOR
- **Threat:** an authenticated user reads or modifies another user's case, document, or evidence by guessing a UUID / `case_number`.
- **Controls (required):** every route is owner-scoped; the API returns `403 FORBIDDEN` whether or not the resource exists (no existence oracle); list routes return only the caller's cases; no public enumeration route exists. **Status:** contract in `docs/API_CONTRACTS.md` §12–13; enforcement is the API route layer's job in Phase 3 — **not yet implemented or tested live**.
- **Residual risk:** medium until integration + security tests run (Phase 8).

### T2 — Sensitive data exposure via logs, errors, or responses
- **Threat:** UTRs, beneficiary identifiers, OTPs, or tokens leak into logs, error messages, or list responses.
- **Controls (implemented):** `backend/encryption.ts` `redact()` for log-safe output; error envelopes in `API_CONTRACTS.md` §1 forbid sensitive values in errors; list responses exclude UTR/beneficiary fields; detail responses return them only to the owner. **Status:** implemented in the Phase 2 modules; route-layer compliance still to be tested.
- **Residual risk:** low in the modules; medium until a log-audit test exists.

### T3 — Stored sensitive fields readable if the database leaks
- **Threat:** a DB backup / dump / breach exposes UTRs and beneficiary data in plaintext.
- **Controls (implemented, with a blocker):** AES-256-GCM (`backend/encryption.ts`): random 12-byte IV per value, 16-byte auth tag, versioned envelope (`v: 1`), key from server-side env only, missing/malformed key is a startup failure (no plaintext fallback).
- **BLOCKER — FLAG F9 (new in Phase 2, measured):** the ciphertext envelope (~110–200 chars) does **not** fit the SQL columns (`utr_reference` VARCHAR(50), `beneficiary_upi_id` VARCHAR(100) — 112 chars measured for a 15-char value, `beneficiary_account` VARCHAR(50), `account_last4` VARCHAR(4)). `encryptField()` throws `COLUMN_TOO_SMALL` rather than truncating. **Until a follow-up migration widens these columns (e.g. TEXT), encrypted values cannot be stored live.** This is the single most important open security item from Phase 2. Do not "fix" it by shortening the IV/tag.
- **Residual risk:** high until F9 is resolved; the code refuses the unsafe path, so the risk is a blocked feature, not a silent exposure.

### T4 — OTP / session abuse
- **Threat:** OTP brute force, OTP replay, session hijacking, enumeration of registered numbers.
- **Controls (implemented):** 6-digit crypto-random OTP, 10-minute expiry, 60-second resend rule, max 5 requests/hour per number, max 3/15 min per IP, max 5 verify attempts per OTP, 15-minute lockout after 5 failures, one-time use (record deleted on success), session tokens are 64-hex-char crypto-random, 7-day expiry (`backend/auth.ts`). The OTP-request response never says whether the number is registered.
- **Residual risk:** low in logic; medium until a live provider is connected and rate limits are tested end-to-end (provider-side limits must match, not replace, these).

### T5 — Malicious evidence uploads
- **Threat:** uploaded executables, oversized files, or files used to attack viewers/storage.
- **Controls (contract, required):** signed upload URLs (15-min expiry), allow-list of content types (JPEG/PNG/WebP images, MP3/MP4/OGG audio, PDF), max 10 MB images/PDF and 25 MB audio, server re-check of type/size on confirm, private bucket, signed download URLs. **Status:** contract only (`API_CONTRACTS.md` §6); not yet implemented.
- **Residual risk:** medium until upload validation is implemented and tested.

### T6 — Prompt / data leakage to the LLM
- **Threat:** structured case data (amounts, UTRs, beneficiary data, unverified statutory sections) is sent to an LLM provider and leaks or is used to fabricate legal content.
- **Controls (implemented):** `rewriteNarrativeStub()` accepts only `narrative_raw`; the production LLM service must preserve factual meaning, organise chronologically, improve grammar, and never invent dates, names, amounts, or legal assertions. `it_act_sections` is never inserted into any document (FLAG F1). **Status:** stub implemented (`generated_by_ai: false` until a provider is connected); the real LLM integration is Phase 5 work and must be reviewed before acceptance.
- **Residual risk:** low while the stub is in place; medium at LLM integration time.

### T7 — Fake deadlines / false legal claims (trust harm)
- **Threat:** the app presents a product reminder as a government deadline, prints an unverified statutory section, presents NPCI as a fraud filing channel, or auto-suggests an RBI Ombudsman escalation the user is not eligible for — causing the user to miss a real window or file wrongly.
- **Controls (implemented):** reminder copy always uses "CaseSaathi suggests…" for 7/3/10-day follow-ups; only the RB-IOS 30/90-day window is labelled a regulatory window (`backend/reminders.ts`); `npci` is re-scoped to UPI HELP in-app only (FLAG F2); ombudsman / `ombudsman_escalation` / `npci_dispute_draft` are gated by the four RB-IOS checks (`backend/cases.ts` `checkRbIosEligibility`, `backend/documents.ts` `generateGatedDocument`); no document promises recovery, a hold, or a refund; `it_act_sections` never appears in documents (FLAG F1).
- **Residual risk:** low in the modules; the remaining risk is UI copy drift in Phase 3 — the domain skill (`india-cyberfraud-domain`) must be re-checked at review.

### T8 — Reminder spam / duplicate delivery
- **Threat:** a user is notified twice (or repeatedly) for the same follow-up, eroding trust.
- **Controls (implemented):** idempotency by (case + channel + remind_at within 1 hour) with `CONFLICT` on duplicates (`backend/reminders.ts` `assertNoDuplicateReminder`); `sent` only after provider acknowledgement (`markSentIfAcknowledged`); retry backoff 1h → 6h → 24h, max 3 retries. The partial index `idx_reminders_remind_at WHERE status = 'pending'` supports the due-query (FLAG F7, created in raw migration SQL).
- **Residual risk:** low in logic; medium until the scheduler runs against a live DB.

### T9 — Secrets in code, chat, or client bundles
- **Threat:** API keys, OTP provider credentials, LLM keys, or the encryption key end up in the repo, chat history, or a client bundle.
- **Controls (policy + code):** no secret is hardcoded anywhere in this repo; the encryption key is env-only (`CASESAATHI_ENCRYPTION_KEY`, server-side); no `NEXT_PUBLIC` secret is permitted; the pasted-key lesson from prior work applies (rotate any key ever pasted in chat; never paste keys in chat again).
- **Residual risk:** low, while no live keys exist. The risk appears when live providers are connected — keys must be entered via the secure secret flow, never in chat.

### T10 — Audit trail gaps
- **Threat:** a sensitive action happens with no record, or the record itself leaks sensitive data.
- **Controls:** `audit_log` records action + user/case ids only — it has no details column (FLAG F8g), which is also the protection: sensitive contents cannot be copied into it. Every case mutation writes a `case_timeline` event and an `audit_log` row (contract).
- **Residual risk:** low. The gap is that event context stays minimal by design.

## 4. Data retention and deletion

- **Drafts:** saved on every intake step; safe local draft cleanup after sync (Phase 4). No authenticated case data in a public service-worker cache.
- **Evidence:** private storage; deleting an evidence row deletes the object. No public URLs are ever stored.
- **Documents:** every edit bumps `content_version` and the pre-edit content is kept as an app-layer history entry (`backend/documents.ts` `editDocument`) until the schema owner adds a history table (FLAG F8c).
- **Account deletion:** a documented procedure is required before release (delete user → cascade deletes cases/evidence/documents/channels/timeline/reminders via the SQL `ON DELETE CASCADE` FKs; audit rows keep ids only). **Not yet written — Phase 3/9 item.**
- **Encryption key rotation:** envelope version (`v: 1`) supports rotation by adding `v: 2` with the new key; old envelopes remain decryptable with the old key until re-encrypted. Rotation procedure to be written when a live key exists.

## 5. Dependency and supply-chain notes

- No third-party dependencies are introduced by the Phase 2 backend modules (Node built-ins only: `node:crypto`). No package install was run.
- Prisma Client, Next.js, the SMS/OTP provider SDK, the LLM SDK, and the storage SDK are **not** installed or configured — they are Phase 3+ / live-build decisions. When they are added, pin versions and run a dependency vulnerability check before acceptance (brief §8).
- The `tsconfig.json` (strict mode, `allowImportingTsExtensions`) covers `backend/**/*.ts` and `prisma/seed.ts`.

## 6. Open security items (carried forward)

1. **FLAG F9 — widen encrypted columns** (follow-up migration) before any live storage of encrypted fields. Highest priority.
2. IDOR / cross-user access tests (Phase 8) — contract exists, enforcement untested.
3. Upload validation implementation + tests (Phase 4).
4. Live OTP provider + LLM provider + storage + scheduler selections (API_CONTRACTS.md Appendix B).
5. Account-deletion procedure (retention §4).
6. Key-rotation procedure (once a live key exists).
7. Log-audit test proving no sensitive value reaches logs (Phase 8).
