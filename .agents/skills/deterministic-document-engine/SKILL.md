# deterministic-document-engine

## Purpose

Generate the three CaseSaathi complaint documents (bank complaint letter, cybercrime complaint draft, 1930 helpline talking points) from one incident intake, using deterministic templates for all structured content and an LLM restricted to narrative rewriting only — so no document ever invents a fact, a date, an amount, or a legal assertion.

## When it should be invoked

- Before creating or changing any document template, the generation pipeline, the narrative service, or the document editor/versioning.
- Before any document is presented to a user as ready for filing.

## Technical rules

- **Three documents, one intake.** Bank complaint letter; cybercrime complaint draft; 1930 helpline talking points. Each is a separate editable document generated from the same validated case record.
- **Deterministic templates.** All structured information (amount, transaction date/time, UTR/reference number, beneficiary identifier, bank, account last four, acknowledgement numbers, dates) is populated **directly from verified application data**. Templates are versioned; placeholder validation runs on every generation.
- **Strict AI boundary (binding).** The LLM receives **only** the user's raw incident narrative (`narrative_raw`). It must **not** receive structured amounts, UTR values, beneficiary information, statutory mappings, or other case fields for the purpose of generating legal content. No structured field may be sent to the LLM, even "for context".
- **What the LLM may do:** preserve the original factual meaning; organise events chronologically; improve grammar and clarity.
- **What the LLM must not do:** invent information; add legal assertions; add unprovided dates, names, or amounts; add statutory sections. **No IT Act / BNS / BNSS section numbers** — none were verified on an official source (research report §5.1).
- **Generation pipeline (in order):** (1) load the relevant deterministic template; (2) retrieve validated structured case information; (3) rewrite `narrative_raw` through the server-side LLM integration; (4) insert the narrative output into the template; (5) validate required placeholders; (6) highlight missing information; (7) present all documents for user review; (8) persist the documents.
- **Versioning.** Every saved edit increments `content_version`. Keep versioned document history. Never permit an incomplete mandatory document to be marked ready for filing.
- **Blank unless verified.** Acknowledgement / reference numbers, dates, and statutory sections stay blank unless the user supplies them or a verified source supports them. Do not pre-fill NCRP acknowledgement prefixes ("229"/"329") — unverified.
- **No promises.** No template may promise recovery, a hold, or a refund. No template may state a deadline that is not a verified regulatory timeline (the RB-IOS window, labelled as such, is the only exception).
- **LLM failure mode.** If the LLM is unavailable (no key, provider error), generation falls back to the raw narrative inserted verbatim into the template, clearly labelled as unedited — never to a fabricated rewrite, and never by silently sending structured fields to the LLM.
- **Server-side only.** The LLM integration runs server-side. No API key reaches the browser. No key is stored in this repo.

## Required inputs

- The validated case record (structured fields + `narrative_raw`).
- The template name and version.
- The LLM configuration (provider, model, key location as a server-side secret — or "none", in which case the fallback applies).

## Expected outputs

- Three generated documents, each with: populated structured fields, rewritten narrative, missing-information highlights, `content_version`, and a ready/not-ready state.
- A generation log entry (template version, whether the LLM ran or the fallback applied) — without copying sensitive field contents.

## Validation criteria

- Structured fields in the output exactly match the case record (spot-check every field, including UTR and amount).
- The narrative contains no date, name, amount, or legal assertion that was not in `narrative_raw`.
- No statutory section number appears in any document.
- An incomplete mandatory document cannot be marked ready (tested, not assumed).
- Every saved edit increments `content_version` and preserves the previous version.

## Things it must never do

- Never send structured case fields to the LLM.
- Never invent a fact, date, amount, name, or legal assertion in a document.
- Never add a statutory section number.
- Never promise recovery, a hold, or a refund.
- Never mark an incomplete mandatory document as ready for filing.
- Never expose an LLM API key to the browser or store it in code, docs, or chat.
