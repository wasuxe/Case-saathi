# india-cyberfraud-domain

## Purpose

Provide the verified Indian financial-cybercrime domain rules that govern CaseSaathi's routing, content, and eligibility logic, so that no product decision, template, or reminder is built on an invented procedure, number, section, or deadline. This skill is the domain authority for the project; where it conflicts with a generic assumption, this skill wins.

## When it should be invoked

- Before writing or changing any user-facing content about reporting, complaints, timelines, or escalation.
- Before designing complaint-channel records, triage routing, Golden Hour content, document templates, reminders, or the RB-IOS eligibility checklist.
- Before seeding `fraud_categories` or `bank_directory`.
- Whenever a new regulatory claim is proposed — it must be verified against an official source and added to `docs/REGULATORY_SOURCE_REGISTER.md` first.

## Technical rules

### Verified rules (from the Phase 0 research report, accessed 29 Nov 2026 IST; sources S1–S15)

1. **No three-submissions rule.** There is no rule that every UPI complaint requires three independent submissions (bank + UPI app + NPCI). The verified model is:
   - **Bank / issuer complaint (Member) is the substantive route for fraud.** NPCI UPI Consolidated Circular §31: "Members are responsible for addressing and resolving the customer complaints raised for UPI transactions." Complaints received by NPCI "shall be redirected to the relevant Member for resolution." NPCI's complaint page (S6): "Complaints with respect to fraudulent/unidentified/unauthorised transactions to be raised with your respective bank for redressal."
   - **UPI HELP (in-app) is for pending/failed transactions and merchant service issues** (Circular §33; UPI HELP Brand Guidelines July 2023, S8). For a fraudulent transaction it directs the user to their bank. For a successful person-to-person transaction, no complaint can be raised in UPI HELP at all.
   - **NPCI / UDIR / URCS is a back-end mechanism between Members and NPCI**, not a third complaint the user files. NPCI's contact page (S7) states NPCI "does not provide direct user support" and contact@npci.org.in is for corporate/business enquiries — never present it as a complaint channel.
   - The second, separate track is the **cybercrime report** (1930 / portal) — a law-enforcement report, not a payment-dispute filing. That is why the app has two tracks (bank + cybercrime), not three payment filings.
2. **Bank first, then RBI Ombudsman — and only then, and only if eligible.** RB-IOS 2026 (in force 1 July 2026, replacing RB-IOS 2021; FAQ updated 1 July 2026, S9) is a **gated** channel with four gates, all of which must be checked (FAQ Q16/Q17):
   - Covered entity (banks per the FAQ list, certain NBFCs, non-bank PPI issuers, Credit Information Companies — **not all regulated entities are covered**).
   - Prior complaint to the concerned Regulated Entity, **with proof** (bank complaint / acknowledgement number and date are required fields for any later filing, Q18).
   - **30 days** without a reply, or the longer RBI/NPCI/Card Network timeline if any, whichever is higher — **or** an unsatisfactory reply.
   - Filing **within 90 days** from the date the applicable timeline expires or the date of the last communication, whichever is later; and the complaint to the entity must have been made before expiry of the limitation period under the Limitation Act, 1963 (no period length is stated in the FAQ — do not state one).
   - A victim who has only called 1930 has **not** satisfied the bank-first gate. Never auto-suggest RBI Ombudsman escalation for every case; never auto-unlock it on a cybercrime complaint alone.
   - Filing routes (Q9): CMS portal https://cms.rbi.org.in; email crpc@rbi.org.in; physical post to CRPC, Reserve Bank of India, Central Vista, Sector 17, Chandigarh – 160017. Contact Centre **14448** (IVRS 24×7; personnel 8 AM–10 PM, Mon–Sat except National Holidays) provides guidance/status only — **complaints cannot be filed through it**. Filing is free; compensation up to ₹30 lakh for consequential loss plus up to ₹3 lakh for loss of time/expenses/harassment/mental anguish. An Award requires acceptance within 30 days; appeal lies only against an Award, within 30 days (extendable by up to 30 days for sufficient reason).
3. **7 / 3 / 10-day reminders are product recommendations, not regulatory deadlines.** Bank follow-up 7 days, UPI follow-up 3 days, cybercrime review 10 days — no official source in this run states them as regulatory deadlines. Store as `reminder_type = product_follow_up` and display as "CaseSaathi suggests checking…". The only reminder dates derived from a verified regulatory timeline are the RB-IOS 30/90-day admissibility window, labelled as such.
4. **1930 and the National Cyber Crime Reporting Portal (S1).** 1930 is the national toll-free helpline for financial cyber fraud, 24×7; portal https://www.cybercrime.gov.in. Emergency (immediate danger) is 112; national women helpline is 181. A portal complaint is a report routed to police; do not state FIR procedure as verified, and phrase the "not an FIR" point cautiously until the portal's own wording is verified.
5. **Only SBI and HDFC numbers are verified** (S14, S15, from their own sites):
   - SBI: general 1800 1234 / 1800 2100 / 1800 11 2211 / 1800 425 3800; unauthorised-transaction reporting **1800 11 1109** (also 94491 12211); contactcentre@sbi.co.in; report.phishing@sbi.co.in; grievance portal https://crcf.sbi.co.in/ccf/.
   - HDFC: unauthorised card/NetBanking/UPI **1800 258 6161**; general 1800 1600 / 1800 2600; complaints **1800 258 3838**; disputes **1800 202 6161 / 1860 267 6161**. Keep unauthorised-transaction and dispute numbers as separate, purpose-labelled numbers — do not merge them. HDFC's "up to 10 working days" is HDFC's own Level-1 service target, not an RBI rule.
   - **All other banks are unverified.** Never invent a customer-support telephone number. Unverified banks get the safe fallback: "check the number on your bank's official website or the back of your card — never trust a number from a search result, SMS or call."
6. **No IT Act / BNS section numbers.** IT Act sections 66/66C/66D and BNS/BNSS sections were **not** verified on an official source in this run and must **not** be printed in generated documents or app content. Verified statutory references only: PSS Act, 2007 (NPCI as authorised UPI operator; RBI TAT circular under s.10(2) r/w s.18); IT Act, 2000 named in general terms only; Limitation Act, 1963 (RB-IOS gate only, no period length); Credit Information Companies (Regulation) Act, 2005, s.18 (RB-IOS non-maintainability only).
7. **Liability (RBI 2017 circular, S11) — general terms only.** Zero liability where the bank is at fault or a third-party breach is notified within three working days; the customer bears the entire loss until reporting where loss is due to customer negligence such as sharing payment credentials. **Never tell a user they have "zero liability"** — it depends on the facts and the bank's determination. The circular concerns **unauthorised** transactions; a victim tricked into authorising a payment is in a different position.
8. **Do not quote a UPI TAT day-count.** The RBI 2019 Harmonisation framework (S12) sets TAT as the outer limit for failed transactions, but its Annex day-count table was not extracted in this run. Do not put a specific UPI TAT day-count in the app until the Annex is read.
9. **Unverified — do not build on these:** NCRP acknowledgement prefixes ("329"/"229") and the "complete within 24 hours" rule; the NCRP step-by-step form flow; e-Zero FIR, its ₹10 lakh threshold, and the three-day conversion rule; the ">₹11,158 crore saved" figure (secondary, unverified); MeitY as a complaint channel (MeitY hosts the IT Act text; no MeitY page fetched sets out a victim complaint procedure).

## Required inputs

- The claim or content to be checked.
- The source register row (S1–S15) it traces to, or a statement that no row exists (in which case the claim is blocked until verified and registered).
- The module / screen / template where the claim will appear.

## Expected outputs

- A verdict per claim: verified (with source row), secondary-only (context, not hard-coded), or unverified/blocked.
- Corrected wording that matches the verified source, with the source row cited.
- Any new source-register row to append (source name, official URL, date accessed, finding, where used).

## Validation criteria

- Every regulatory or operational assertion in the output traces to a register row.
- No phone number, section number, timeline, or deadline appears without a verified source row.
- RB-IOS content shows all four gates; reminders are labelled product vs regulatory-window correctly.
- Bank numbers appear only for SBI/HDFC as verified, or as the safe fallback.

## Things it must never do

- Never invent a phone number, statutory section, timeline, deadline, or database field.
- Never present a secondary source (PIB, The Hindu, sansad.in) as the authority for a procedure.
- Never promise fund recovery, a hold, or a refund.
- Never present a product reminder as a government deadline.
- Never auto-suggest RBI Ombudsman escalation for every case.
- Never present NPCI as a parallel filing destination for fraud, or its corporate email as a complaint channel.
- Never state e-Zero FIR, acknowledgement prefixes, or TAT day-counts as verified facts.
