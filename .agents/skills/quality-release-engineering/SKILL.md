# quality-release-engineering

## Purpose

Prove that CaseSaathi works — with tests, audits, and evidence — before anything is called complete, and stop any release that cannot show its evidence. Compilation success is not proof of completion.

## When it should be invoked

- Before a module is accepted, at the end of every phase (Phase 8 independent review, and each earlier phase's acceptance contract).
- Before any deployment, release note, or claim that a workflow functions.
- Whenever a test fails, a security finding appears, or a result is claimed without evidence.

## Technical rules

- **Phase acceptance contract (every phase).** Produce: (1) what was implemented; (2) files created or changed; (3) architecture decisions; (4) tests executed; (5) tests passed and failed; (6) known issues; (7) security implications; (8) remaining dependencies; (9) next phase readiness. Do not silently skip failed tests. Do not conceal blockers. Do not fabricate successful deployment, test results, or integrations. The principal agent must review the output before accepting the phase.
- **Unit tests.** Validation; encryption/decryption round-trips; document template rendering; narrative processing (no invented facts); reminder calculation (product vs regulatory-window typing); status transitions (including illegal transitions rejected).
- **Integration tests.** Authentication (invalid/expired OTP rejected, rate limits enforced); database interactions (once `schema.sql` arrives — **blocked until then**); case creation; evidence metadata; document generation; complaint-channel updates; reminder processing.
- **End-to-end tests (Playwright).** Simulate the full journey: (1) new user onboarding; (2) fraud category selection; (3) Golden Hour actions; (4) intake completion; (5) evidence attachment; (6) draft generation; (7) document editing; (8) complaint-channel acknowledgement; (9) dashboard tracking; (10) reminder processing. Each step must run against the real flow, not a mocked happy path alone.
- **Security tests.** Cross-user data access; unauthorised case access; IDOR; encryption implementation; sensitive logging (no UTR/OTP/secret in logs); upload validation; authentication abuse; secret exposure (no secret in client bundle, docs, or logs).
- **Performance and accessibility.** Lighthouse; PWA checks (manifest, service worker, installability, offline fallback); accessibility audits (automated checks + manual keyboard/screen-reader pass); mobile responsive tests; offline intake tests; network-failure tests. Establish documented performance targets and investigate failures — do not lower the target silently.
- **Honesty rules.** Say "code-checked" when only code was read; say "live-tested" only after the real action ran. Never describe a partially implemented system as production-ready. Never claim a deployment was tested unless it was. If the user must provide a schema, credential, or authorisation, name that dependency explicitly.
- **Definition of done (release).** Builds successfully; core workflows function; database models match the supplied `schema.sql`; real source-verified lookup data is available; auth works; sensitive fields are protected; offline intake works and sync is tested; documents use deterministic structured fields; LLM access is restricted to narrative rewriting; editing preserves versions; channels direct users to official destinations; status tracking functions; reminders function without duplicate delivery; English and Hindi usable; core PWA features work; E2E tests pass; security findings addressed or documented; README and setup instructions complete; deployment actually tested.

## Required inputs

- The module or phase under review, with its acceptance criteria.
- The test plan (what will run, where, against what data — labelled sample data only, never real victim data).
- The previous phase's acceptance contract (for continuity of open issues).

## Expected outputs

- A test report: tests executed, passed, failed (with the failure and the fix or the blocker), and what was not tested.
- A release verdict: accept, accept with documented conditions, or block — with reasons.
- Updated known-issues and remaining-dependencies lists.

## Validation criteria

- Every acceptance criterion has at least one test or a named reason it cannot yet be tested (e.g. "blocked: schema.sql missing").
- No failed test is hidden, skipped silently, or re-labelled as passed.
- No release claim appears without the evidence behind it.
- Security findings are addressed or documented — never silently dropped.

## Things it must never do

- Never treat successful compilation as proof of completion.
- Never fabricate a test result, a deployment, or an integration.
- Never present a code check as a live test.
- Never approve a release with an open critical security finding or an unaddressed failed E2E step.
- Never invent test data that looks like a real person's case (no real names, account numbers, or UTRs in fixtures).
