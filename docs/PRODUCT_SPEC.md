# CaseSaathi — Product Specification

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 0 — Discovery and Research (spec frozen from verified research, 29 Nov 2026 IST)
**Status:** Specification only. No build is live, no production deployment exists, and no database has been designed (see `DATABASE_DESIGN.md` — BLOCKED).
**Source of truth for facts in this document:** `~/workspace/research_notes/casesaathi-phase0/report.md` (Phase 0 Research Report, accessed 29 Nov 2026 IST). Every regulatory or operational assertion in this spec traces to a source in `REGULATORY_SOURCE_REGISTER.md` (S1–S15). Nothing here invents a phone number, statutory section, timeline, or database field.

---

## 1. Problem

An Indian citizen who has experienced UPI or digital-payment fraud typically has to explain the same incident repeatedly — to their bank, through UPI grievance channels, and to the national cybercrime authorities — while stressed, under time pressure, and unsure which channel does what.

CaseSaathi exists to reduce that burden, not to replace any of those channels.

## 2. Core proposition

**ONE INCIDENT INTAKE. MULTIPLE ACCURATE COMPLAINT DRAFTS. ONE CENTRAL CASE DASHBOARD.**

- The user documents the incident **once**.
- The app generates **structured complaint drafts** from that one intake.
- All channels, acknowledgements, documents, evidence, and reminders live on **one case dashboard**.

## 3. What CaseSaathi does

- Helps the victim understand their immediate next steps (Golden Hour actions).
- Documents the incident once, in a guided multi-step intake, with save-and-resume.
- Organises supporting evidence (uploads with metadata).
- Generates three structured complaint drafts from the one intake:
  1. Bank complaint letter.
  2. Cybercrime complaint draft.
  3. 1930 helpline talking points.
- Navigates the user to **verified official complaint channels** (links and purpose-labelled phone numbers only where verified — see §8).
- Tracks acknowledgements and reference numbers the user records after filing.
- Sends follow-up reminders (product recommendations — see §9).
- Explains the available grievance procedures, including when RBI Ombudsman escalation is and is not available.

## 4. Product boundary — what CaseSaathi is NOT

CaseSaathi is an **information, documentation and case-management tool**. It is NOT:

- A law firm.
- A financial institution.
- A police authority.
- A money-recovery service.
- An automatic government complaint-submission platform.

**It never promises fund recovery or guaranteed complaint resolution.** Reporting triggers a process; it does not guarantee a refund, a hold on funds, or any outcome. No generated document may promise recovery, a hold, or a refund. No automated form submission, browser scraping, or unofficial government API integration is permitted — the user completes the actual complaint on the official channel.

All educational content is general information, not legal advice. The RBI FAQ on RB-IOS 2026 itself carries that labelling, and the app must carry the same.

## 5. Users

- **Primary user:** an Indian citizen who has just experienced UPI / digital-payment fraud, using a mid-range Android phone on a variable network, under stress.
- **Design posture:** calm, plain language, large touch targets, minimal cognitive load, one primary question per intake step, clear progress, sticky primary actions where appropriate.

## 6. Languages

- **English and Hindi** at launch, via proper localisation (locale files, not translations embedded in component code).
- RBI CMS filing is in Hindi and English; the app must not claim other languages are supported for official filing unless verified.

## 7. Mobile-first

- Mobile-first responsive design, optimised for mid-range Android devices and variable network conditions.
- Progressive Web App: installable, offline fallback, offline draft persistence (IndexedDB), network-aware sync.
- Avoid unnecessary animations and oversized visual effects.

## 8. The nine modules

### MODULE 01 — Onboarding and Authentication

- Welcome screen; phone-number input; OTP input; resend OTP; error handling; authenticated session; preferred-language selection.
- Acceptance: invalid numbers rejected; expired OTPs rejected; rate limits enforced; no sensitive authentication data logged.

### MODULE 02 — Home Dashboard

- Primary CTA: **"I've been scammed"**.
- Secondary navigation: My Cases · Know Your Rights · Scam Advisories · Profile and Settings.
- Designed for a person experiencing stress: clear language, large buttons, minimal cognitive load.

### MODULE 03 — Fraud Triage

- Fraud categories as accessible interactive cards, retrieved from the database (not hard-coded).
- Categories named in the brief (examples): UPI QR fraud; fake collect request; OTP phishing; unauthorised transaction; investment scam; job scam; social engineering; other digital-payment fraud.
- Each category maps to verified structured reference information. **Do not invent statutory sections** — only the references verified in the research report (§5 of the report) may be shown.
- **Routing rule (verified):** for UPI fraud categories, route to "bank first". Do **not** suggest filing the same fraud in UPI HELP as a separate remedy. UPI HELP in the app is for pending/failed transactions and merchant service issues; for a fraudulent transaction it directs the user to their bank, and for a successful person-to-person transaction no complaint can be raised in UPI HELP at all (NPCI UPI HELP Brand Guidelines, July 2023 — S8).

### MODULE 04 — Golden Hour Actions

Appears immediately after triage. Three actions, in this order:

1. **Contact the user's bank** — block the card / UPI / net-banking first, then make a written complaint; keep the bank complaint / acknowledgement number.
2. **Call the national cybercrime helpline 1930** — toll-free, 24×7, for financial cyber fraud (S1). Emergency (immediate danger) is 112.
3. **Preserve transaction records and evidence.**

- Use verified bank support information only. Safe fallback if a bank number is unavailable: "check your bank's official website / the back of your card — never trust a number from a search result, SMS or call."
- Preload essential content; target an instant, usable first render without blocking API calls.
- **Must not claim that money can be recovered.**

### MODULE 05 — Guided Fraud Intake

Multi-step wizard, one primary question per step, with field-level validation and helpful explanations. Captures:

- Amount lost; transaction date; transaction time; UTR / reference number; beneficiary UPI ID or account identifier; bank; last four account digits; evidence uploads; incident narrative.
- Save and resume an incomplete case.
- Offline: IndexedDB draft persistence, connectivity detection, retry-based sync, idempotent upload/sync, conflict handling, clear sync status, safe local draft cleanup.
- Do **not** cache authenticated case API responses in a public service-worker cache. Do **not** describe browser-side storage as fully secure without a documented encryption and threat model.

### MODULE 06 — Document Generation

Three separate editable documents:

1. Bank complaint letter.
2. Cybercrime complaint draft.
3. 1930 helpline talking points.

- **Deterministic templates.** All structured fields (amount, dates, UTR, beneficiary, bank, acknowledgement numbers) are populated directly from verified application data.
- **Strict AI boundary:** the LLM receives **only** the user's raw incident narrative. It must not receive structured amounts, UTR values, beneficiary information, statutory mappings, or other case fields for generating legal content. It must preserve the original factual meaning, organise events chronologically, improve grammar and clarity, and must not invent information, add legal assertions, or add unprovided dates, names, or amounts.
- Pipeline: load template → retrieve validated structured case data → rewrite narrative_raw via server-side LLM → insert into template → validate required placeholders → highlight missing information → present for user review → persist. Every saved edit increments `content_version`; versioned document history is kept.
- Never permit an incomplete mandatory document to be marked ready for filing.
- Acknowledgement / reference numbers, dates, and statutory sections stay blank unless the user supplies them or a verified source supports them. **No IT Act / BNS / BNSS section numbers** — none were verified on an official source in this run.

### MODULE 07 — Guided Filing

For each verified complaint channel:

- Display the relevant instructions; provide the official destination link; allow copying the generated document; let the user record completion; capture acknowledgement / reference number and submission date; update complaint status; record progress in the case timeline.
- **Channels (configurable records, not hard-coded text):** bank (Member) · UPI HELP in-app (pending/failed/merchant only) · cybercrime portal / 1930 · RBI Ombudsman (gated — see §10) · police FIR (information only).
- **No** automated form submission, browser scraping, or unofficial government API integrations. The user completes the actual complaint on the official channel.
- NPCI is **not** a parallel filing destination for fraud: complaints received by NPCI are redirected to the relevant Member bank (NPCI UPI Consolidated Circular §31, S5; npci.org.in/complaint-register, S6). NPCI's contact email (contact@npci.org.in) is for corporate/business enquiries, not a complaint channel (S7).

### MODULE 08 — Case Dashboard

Displays: case identification; fraud category; reported amount; case creation date; complaint-channel statuses; acknowledgement numbers; document versions; evidence; timeline; next scheduled reminders.

Actions: view documents; add evidence; update complaint status; set reminder; open official channel.

States: empty, pending, submitted, acknowledged, resolved, rejected — each meaningful, never a fake "resolved".

### MODULE 09 — Know Your Rights and Scam Advisories

Educational pages: reporting guidance; safe evidence preservation; UPI safety; bank grievance information; relevant official contacts; scam-awareness material.

- Built so regulatory updates can be reflected without rewriting the application (content driven by the source register / configurable records).
- Clearly distinguishes educational information from legal advice.
- Must include, in general terms only: the RBI 2017 customer-protection / limiting-liability position (zero liability where the bank is at fault or a third-party breach is notified within three working days; the customer bears the entire loss until reporting where loss is due to customer negligence such as sharing payment credentials — S11). **The app must not tell a user they have "zero liability"** — that depends on the facts and the bank's determination. The circular concerns **unauthorised** transactions; a victim tricked into authorising a payment is in a different position.

## 9. Reminders — product recommendations, not deadlines

Suggested initial defaults (from the brief):

- Bank complaint follow-up: **7 days**.
- UPI complaint follow-up: **3 days**.
- Cybercrime complaint status review: **10 days**.

**These are CaseSaathi follow-up recommendations, not statutory complaint deadlines.** No official source in this run states them as regulatory deadlines. In the app they must be labelled "CaseSaathi suggests checking…" and stored as `reminder_type = product_follow_up`.

The **only** reminder dates in the app that derive from a verified regulatory timeline are the RB-IOS admissibility window (see §10), labelled as such — not as a deadline to recover money.

## 10. RBI Ombudsman escalation — gated, never automatic

RB-IOS 2026 (in force 1 July 2026, replacing RB-IOS 2021; FAQ updated 1 July 2026 — S9) is a **gated** channel. The app shows it as "locked until eligible" with a computed four-gate checklist:

1. **Covered entity?** Covered: banks (per the FAQ's list), certain NBFCs, non-bank Prepaid Payment Instrument issuers, Credit Information Companies. **Not all regulated entities are covered** — if not covered, the complaint is not maintainable under RB-IOS 2026.
2. **Bank-first with proof?** The complainant must first have approached the concerned Regulated Entity, with proof of that complaint (bank complaint / acknowledgement number and date are required fields for any later filing — FAQ Q18).
3. **30-day / longer-timeline test:** file only after 30 days without a reply (or the longer RBI/NPCI/Card Network timeline, if any, whichever is higher), **or** after an unsatisfactory reply.
4. **90-day window:** file within 90 days from the date the applicable timeline expires or the date of the last communication from the entity, whichever is later. The complaint to the entity must also have been made before expiry of the limitation period under the Limitation Act, 1963 (no period length is stated in the FAQ — do not state one).

Other bars (FAQ Q16) include: same grievance pending/settled before the Ombudsman or a court/tribunal/arbitrator; incomplete information; frivolous/vexatious complaints. (Criminal proceedings / police investigation are not treated as the same grievance for this purpose.)

Filing routes (Q9): CMS portal at https://cms.rbi.org.in; email crpc@rbi.org.in; physical post to CRPC, Reserve Bank of India, Central Vista, Sector 17, Chandigarh – 160017. Contact Centre 14448 (IVRS 24×7; personnel 8 AM–10 PM, Mon–Sat except National Holidays) provides guidance and status only — **complaints cannot be filed through it**. Filing is free (Q21); compensation up to ₹30 lakh for consequential loss plus up to ₹3 lakh for loss of time / expenses / harassment / mental anguish (Q22–Q23). An Award requires the complainant's acceptance within 30 days; appeal lies only against an Award, within 30 days (extendable by up to 30 days for sufficient reason).

**A victim who has only called 1930 has not satisfied gate 2.** The app must never auto-suggest "escalate to RBI Ombudsman" for every case, and must never auto-unlock the channel on the basis of a cybercrime complaint alone.

## 11. Verified facts the app may use — and what it must not

**May use (verified 29 Nov 2026 IST):**

- 1930 — national toll-free helpline for financial cyber fraud, 24×7; portal https://www.cybercrime.gov.in (S1).
- 112 — national emergency helpline; 181 — national women helpline (portal homepage, S1).
- 14448 — RBI Contact Centre IVRS, 24×7 (S9).
- SBI numbers (S14): general 1800 1234 / 1800 2100 / 1800 11 2211 / 1800 425 3800; unauthorised-transaction reporting **1800 11 1109** (also 94491 12211); contactcentre@sbi.co.in; report.phishing@sbi.co.in; online grievance portal https://crcf.sbi.co.in/ccf/.
- HDFC numbers (S15): unauthorised card/NetBanking/UPI **1800 258 6161**; general 1800 1600 / 1800 2600; complaints **1800 258 3838**; disputes **1800 202 6161 / 1860 267 6161** (keep unauthorised-transaction and dispute numbers as separate, purpose-labelled numbers — do not merge them). HDFC Level-1 target "up to 10 working days" is HDFC's own service target, not an RBI rule.
- PSS Act, 2007 (NPCI as authorised UPI operator; RBI TAT circular issued under s.10(2) r/w s.18); IT Act, 2000 named in general terms only; Limitation Act, 1963 (RB-IOS gate only, no period length); Credit Information Companies (Regulation) Act, 2005, s.18 (RB-IOS non-maintainability only).

**Must NOT use (unverified in this run):**

- IT Act sections 66 / 66C / 66D or any other IT Act section number.
- BNS sections (e.g. 318, 336) or BNSS sections (e.g. 173, Zero FIR provisions).
- Any per-system TAT day-count for UPI (RBI 2019 Harmonisation Annex table not extracted).
- Any "bank must resolve in X days" rule as a standalone RBI direction.
- NCRP acknowledgement prefixes ("329" for 1930, "229" for portal) or a "complete within 24 hours" rule — secondary only, do not hard-code.
- e-Zero FIR, its ₹10 lakh threshold, or a three-day conversion rule — unverified on any official page fetched in this run.
- Any bank's fraud / customer-care number other than SBI and HDFC above.
- The ">₹11,158 crore saved in >32.80 lakh complaints" figure (secondary, unverified) — do not put it in the app without re-checking the primary release.
- "Portal complaint is not an FIR" as a verified portal fact — phrase cautiously until the portal's own wording is verified.

## 12. Non-functional requirements

- **Security:** application-layer authenticated encryption (AES-256-GCM or documented equivalent) for UTR and beneficiary information; field-level access control; strict API validation; rate limiting; private evidence storage with signed URLs; safe upload validation; audit logging without copying sensitive field contents; sensitive-data log redaction; never store full bank account numbers; never expose API secrets to the browser; never place secrets in `NEXT_PUBLIC` variables; never log UTRs, beneficiary identifiers, account information, OTPs, or authentication secrets. See `ARCHITECTURE.md` and the security-privacy-engineering skill.
- **Accessibility:** WCAG-oriented, accessible forms, focus states, large touch targets, screen-reader-safe status indicators.
- **Performance:** instant usable first render for Golden Hour content; skeleton loaders only where useful.
- **Testing:** unit, integration, end-to-end (10-step journey), security, performance, and accessibility tests — see `IMPLEMENTATION_PLAN.md` and the quality-release-engineering skill. Compilation success is not proof of completion.

## 13. Open items (Phase 0 follow-ups — do not build on these)

1. NCRP acknowledgement prefixes and "complete within 24 hours" rule.
2. NCRP step-by-step form flow (fields, categories, evidence limits, OTP validity).
3. e-Zero FIR — threshold, states covered, 3-day conversion rule.
4. "Portal complaint is not an FIR" — verify against the portal's own wording.
5. RBI Harmonisation TAT Annex day-counts for UPI.
6. Customer-liability caps in the RBI 2017 circular.
7. All bank numbers except SBI and HDFC.
8. IT Act / BNS / BNSS section numbers.
9. Whether the RBI 2019 TAT circular's reference to "RB-IOS, 2021" has been updated (cite RB-IOS 2026).
10. MeitY's role — hosts the IT Act and issues intermediary due-diligence advisories; no MeitY page fetched sets out a victim complaint procedure. Do not present MeitY as a complaint channel.

## 14. Definition of done (product level)

CaseSaathi is deliverable only when: the application builds; core workflows function; database models match the supplied `schema.sql` (not yet supplied — blocked); real source-verified lookup data is available; authentication works; sensitive fields are protected; offline intake works and sync is tested; documents use deterministic structured fields; LLM access is restricted to narrative rewriting; editing preserves document versions; complaint channels correctly direct users to official destinations; status tracking functions; reminders function without duplicate delivery; English and Hindi interfaces are usable; core PWA features work; E2E tests pass; security findings are addressed or documented; README and setup instructions are complete; deployment has actually been tested.

**Never describe a partially implemented system as production-ready.**
