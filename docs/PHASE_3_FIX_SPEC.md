# CaseSaathi — Phase 3 fix spec: enforce server-side validation in `saveDraft`

**Prepared:** 2026-11-29 (IST), from the Phase 3 acceptance defect. Not yet applied.
**Status:** approved by the user 2026-11-29 (option A). Apply via the artifact builder; do not hand-edit the artifact source or run `bun run build`.

## The defect (verified from the files, not re-probed)

`server/src/actions.ts` `saveDraft` (in `workspace/ts-spaces/casesaathi/`)
has no validation beyond Zod max-lengths. It writes whatever it receives
straight to the demo DB. Phase 3 acceptance found two drafts accepted that
`backend/cases.ts` forbids:

- amount `"0"` (id 2) — `validateAmountLost` requires amount > 0
- UTR `"bad utr!!"`, beneficiary `"not-a-upi-id"`, last-4 `"12"`, narrative
  9 chars (id 3) — `validateUtr` (1–50 alphanumeric), `validateBeneficiaryUpi`
  (`name@bank`), `validateAccountLast4` (exactly 4 digits) and
  `validateNarrative` (20–5000 chars) all reject these

Client-side checks exist (`client/src/App.tsx` `validate()`, lines ~208–215)
but they are bypassable — any direct call to the server action skips them.
Per `docs/API_CONTRACTS.md`, the server is the enforcement point.

## Design constraint found while preparing this fix — drafts are partial

`saveDraft` is called on **every** Next step and on "Save draft & exit"
(`App.tsx`, wizard buttons), with mostly-empty fields — e.g. after step 0
only the amount is filled. Full validation on every save would break draft
saving. So the fix must be two-tier:

### Tier 1 — `status: "draft"`: validate only what is present

- Empty fields are allowed.
- Any non-empty field must pass its format rule; a malformed present value
  is rejected with the field's error message (same messages as
  `backend/cases.ts`).
- amount, if present: `validateAmountLost` (> 0, max 2 decimal places,
  < 10,000,000,000).
- UTR, if present: `validateUtr` (1–50 alphanumeric).
- beneficiary, if present: see the single-field rule below.
- last-4, if present: `validateAccountLast4` (exactly 4 digits) and
  `rejectFullAccountNumber` (a 9–18 digit value in the last-4 field is rejected).
- narrative, if present: `validateNarrative` (20–5000 chars).
- transaction date/time, if present: `validateTransactionDatetime`
  (valid date, not in the future).

### Tier 2 — `status: "completed"`: full validation

All of Tier 1, plus the required-field rules from `validateCaseDraft` /
`requireTransactionIdentifier`:

- amount required and > 0; transaction date required and not in the future;
- at least one of UTR / beneficiary UPI / beneficiary account;
- narrative required, 20–5000 chars;
- last-4 exactly 4 digits when present; full account numbers rejected.

## The artifact's single `beneficiary` field

The demo app has one `beneficiary` field (UPI ID **or** account), while
`backend/cases.ts` has two validators. Server rule for the fix:

- contains `@` → `validateBeneficiaryUpi` (`name@bank` shape);
- all digits → `validateBeneficiaryAccount` (9–18 digits);
- anything else non-empty → reject ("Enter a UPI ID like name@bank, or a 9–18 digit account number").

## One discrepancy the user should confirm (no silent choice)

- **UTR:** client `validate()` requires exactly 12 digits; backend
  `validateUtr` allows 1–50 alphanumeric. The server fix enforces the
  **backend** rule (it rejects `"bad utr!!"` and accepts other banks'
  reference formats). The client's 12-digit check should then be relaxed
  to the backend rule, keeping "usually 12 digits" as hint text only —
  otherwise the UI would block valid non-12-digit UTRs the server accepts.
- **Narrative:** client requires 10 chars, backend requires 20. Align the
  client to 20 when the server fix lands, so the wizard and server agree.

## Re-probe checklist (after the fix, before Phase 4)

Same invalid cases as Phase 3 acceptance, all must now be rejected by the
server action (not just by the client wizard):

1. amount `"0"` → rejected
2. UTR `"bad utr!!"` → rejected
3. beneficiary `"not-a-upi-id"` → rejected
4. last-4 `"12"` → rejected
5. narrative 9 chars → rejected
6. future transaction date → rejected
7. valid draft (amount ₹12,500, 12-digit UTR, `name@okhdfc`, last-4 `1234`,
   narrative ≥ 20 chars) → saved; then `status: "completed"` → saved
8. partial draft (amount only, everything else empty) → saved, so the
   step-by-step wizard still works

## Also ready: FLAG F9 migration (separate decision)

`prisma/migrations/0002_widen_encrypted_columns/migration.sql` (draft,
unapplied) widens the four encrypted columns to TEXT. It must be paired
with updating `backend/encryption.ts` `COLUMN_WIDTHS`, which still lists
50/100/50/4 and would otherwise keep throwing `COLUMN_TOO_SMALL` after
widening. No live Postgres exists here, so it cannot be applied or tested
live yet — it is ready to apply when a live database exists.
