# CaseSaathi — Offline & Sync Design

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 4 — Evidence and Offline Capability
**Date:** 29 November 2026 (IST)
**Status:** Design + implemented in the demo artifact (slug `casesaathi`). Nothing here is live: no live Postgres, no live storage, no live SMS, no live submission.

This document is the design record for Module 05's offline behaviour and for
evidence handling. It implements PRODUCT_SPEC §5 and §7, API_CONTRACTS §4
and §6, and DESIGN_TOKENS §8 (offline and sync states).

---

## 0. Principles

1. **The victim's work must never be lost because the network dropped.**
   A draft saved on the phone is a draft saved — it survives reloads,
   app restarts, and going offline.
2. **Offline is a normal state, not an error.** The app never blocks the
   Golden Hour screen for being offline, and never shows a scary error
   for a lost connection.
3. **Sync is explicit and visible.** Every draft and every evidence item
   shows one sync state at all times: `Saved on this phone` /
   `Syncing…` / `Synced` / `Sync failed — will retry`. Sync state is
   never hidden in a menu.
4. **No duplicates, ever.** Retrying a sync must never create a second
   case or a second copy of the same evidence item.
5. **No authenticated data in a public cache.** Authenticated case API
   responses are never put in a public service-worker cache.
6. **Browser storage is not described as fully secure.** Local drafts
   and evidence metadata live in the browser/device store; the design
   does not claim that store is fully secure. Sensitive fields are
   protected by the application-layer encryption and threat model in
   `docs/SECURITY_THREAT_MODEL.md` (FLAG F5/F9) — the local store is a
   convenience copy, not the security boundary.

---

## 1. What is stored locally

The demo artifact keeps its local copy in its own app storage (the
artifact's demo database). The production target is IndexedDB; the
shapes are identical so the production move is a storage-adapter
change, not a redesign.

### 1.1 Local stores (production: IndexedDB object stores)

| Store | Key | Contents |
|---|---|---|
| `drafts` | `local_id` (client UUID) | The intake draft: fraud category, amount, transaction date/time, UTR, beneficiary, bank, last-4, narrative, evidence metadata refs, `status` (`draft` / `completed`), `updated_at`, `sync_state`, `idempotency_key`, `server_case_number` (once synced) |
| `evidence` | `local_id` (client UUID) | Evidence metadata only: `case_local_id`, `evidence_type`, `file_name`, `file_type` (MIME), `file_size_bytes`, `uploaded_at`, `sync_state`, `idempotency_key`, `server_evidence_id` (once synced). **The file bytes are not stored in IndexedDB in the demo** — see §2. |
| `outbox` | `local_id` | Pending sync operations, in order: `{ op: 'upsert_draft' \| 'add_evidence' \| 'delete_evidence', payload, idempotency_key, attempts, next_retry_at }` |
| `sync_meta` | `key` | `last_sync_at`, `pending_count`, `online` (last known) |

### 1.2 What is NOT stored locally

- Full bank account numbers — never stored, anywhere (PRODUCT_SPEC §12).
- OTPs, session tokens, or API secrets — never in browser storage.
- UTR / beneficiary values in logs, and never in a service-worker cache.
- Evidence file bytes in the demo: only metadata is captured (file name,
  type, size, uploaded timestamp). Real file upload goes through the
  signed-URL flow in API_CONTRACTS §6 once a storage provider is
  connected; that is a live dependency, not claimed working here.

---

## 2. Evidence handling

### 2.1 Accepted types and size limits (API_CONTRACTS §6)

| Kind | MIME types | Max size |
|---|---|---|
| Images | `image/jpeg`, `image/png`, `image/webp` | 10 MB |
| Audio | `audio/mpeg`, `audio/mp4`, `audio/ogg` | 25 MB |
| Documents | `application/pdf` | 10 MB |

Anything else is rejected **before** it is stored, with a friendly
message naming the allowed types. Over-size files are rejected with
`PAYLOAD_TOO_LARGE` semantics ("This file is over the 10 MB limit for
images"). Validation runs on the client for instant feedback **and**
on the server action — the server is the enforcement point, same as
the Phase 3 validation fix (see `docs/PHASE_3_FIX_SPEC.md`).

### 2.2 Evidence types (from `schema.sql` `evidence_type` enum)

`screenshot_transaction`, `screenshot_chat`, `call_recording`,
`sms_screenshot`, `bank_statement`, `other`. The user picks the type
when adding the file; the type is stored with the metadata.

### 2.3 Metadata captured per item

`file_name`, `file_type`, `file_size_bytes`, `uploaded_at`
(ISO 8601 UTC), `evidence_type`, and the owning case. The demo shows
the list per case with name, type, size, and upload time, and lets the
user remove an item (removal is itself an outbox operation, so it
syncs too — a delete made offline is not lost).

### 2.4 Signed-URL flow (production, not live)

`POST /cases/{case_number}/evidence/upload-url` → signed PUT URL
(15-minute expiry) → client uploads bytes directly to storage →
`POST /evidence/{id}/confirm` → server verifies the object exists,
re-checks type/size, stores the private `file_url`. The demo does not
perform this flow; it records metadata only and labels the item
"Metadata saved on this phone — file upload needs a storage provider".

---

## 3. Connectivity detection

- The app listens to the browser `online` / `offline` events **and**
  treats a failed sync attempt as offline evidence (a failed fetch is
  a stronger signal than the event alone).
- The header always shows the connection state: a persistent,
  non-alarming banner when offline — "You're offline. Drafts save on
  this phone and sync later." (DESIGN_TOKENS §8, warning-soft banner).
  It never blocks Golden Hour.
- The indicator is also a button: tapping it when back online triggers
  an immediate sync attempt ("Try syncing now").

---

## 4. Sync protocol

### 4.1 Idempotency — the duplicate-prevention rule

Every local draft and every evidence item gets a client-generated
**idempotency key** (UUID) at creation time. The key is sent with
every sync attempt for that item and never changes.

- The server de-duplicates by key (API_CONTRACTS §4: `Idempotency-Key`
  header; §10 reminder de-duplication is the same pattern). A retry
  with the same key returns the existing server record instead of
  creating a second one.
- A case is identified locally by `local_id` and, once synced, by
  `server_case_number` (`FR-YYYY-NNNN`). The mapping is stored in the
  `drafts` row so a later edit updates the same server case.
- Evidence is identified the same way: `local_id` → `server_evidence_id`.

### 4.2 Sync flow (outbox pattern)

1. Any change (draft save, evidence add/remove) writes the local store
   **first** and appends an outbox entry, in order. The user sees
   "Saved on this phone" immediately — saving never waits for the
   network.
2. When online, the sync worker processes the outbox in order:
   `upsert_draft` for the case, then `add_evidence` for its items.
   Each op sends its idempotency key.
3. On success the server id is stored back, the outbox entry is
   removed, and the item's state becomes `Synced` with `last_sync_at`.
4. On failure the entry stays, `attempts` increments, and the item
   shows "Sync failed — will retry".

### 4.3 Retry with backoff

- Attempts: immediate → 30 s → 2 min → 10 min → 30 min, then hourly
  while still pending (max 8 attempts before the item is flagged for
  manual retry; it is never silently dropped).
- Retries are also triggered by: coming back online, the user tapping
  "Try syncing now", and opening the case.
- Backoff state is visible: "Sync failed — will retry" plus the next
  retry time where space allows; the user can always retry manually.

### 4.4 Conflict handling

Conflicts are possible because a draft can be edited on the phone
while a (future) server copy exists. The rule for this phase:

- **Last-write-wins by `updated_at`, with the user told.** When the
  server copy is newer than the local copy at sync time, the sync
  keeps the server copy, marks the local draft "Updated elsewhere —
  review before editing", and shows both timestamps. The local
  version is not silently overwritten: the pre-sync local content is
  kept in the `drafts` row as `conflict_backup` until the user
  confirms or re-saves.
- Within the demo (single device, no live server) conflicts cannot
  occur; the rule is recorded here so the production sync worker
  implements it, and the demo's sync status still distinguishes
  "Saved on this phone" from "Synced" so the distinction is visible.
- Deleting a case locally while it has unsynced changes: the delete
  is queued in the outbox like any other op, so the server copy is
  removed on sync rather than resurrected by a later retry.

### 4.5 Sync status model

| State | Meaning | Shown where |
|---|---|---|
| `Saved on this phone` | Local write done, not yet attempted to sync (offline, or just saved) | Draft card, evidence item, intake header |
| `Syncing…` | An attempt is in flight | Same, with a labelled spinner (DESIGN_TOKENS §6) |
| `Synced` | Server acknowledged (or, in the demo, the local store confirmed) the latest version | Same, with `last_sync_at` |
| `Sync failed — will retry` | Last attempt failed; outbox entry retained with backoff | Same, with a "Try again" action |

---

## 5. Service worker and caching — what is cached, what is not

- **Cached (public, safe):** the app shell, static assets, Golden Hour
  content (preloaded verified content — 1930, SBI/HDFC numbers, the
  cybercrime.gov.in link, the safe bank fallback). Golden Hour must
  render instantly offline.
- **Never cached in a public service-worker cache:** any authenticated
  case API response (case detail, drafts, evidence, documents,
  timeline, reminders). Authenticated responses are fetched
  network-only; offline they come from IndexedDB, not from the cache.
- The service worker serves an offline fallback page for navigation
  requests when the shell is unavailable; it never serves a stale
  authenticated response.

---

## 6. Safe draft cleanup

- Drafts are deleted only by an explicit user action ("Delete draft")
  with a confirm step, or automatically 90 days after the case is
  `closed` (production rule; not implemented in the demo).
- Deleting a draft removes its local row, its evidence metadata, and
  its outbox entries — except a pending delete is itself queued (see
  §4.4) so the server copy is removed on sync.
- "Clear all local data" (Settings) removes drafts, evidence metadata,
  and the outbox, and says so in plain language before confirming.
  It never deletes anything that has already synced without telling
  the user the synced copy remains on the server.
- Evidence metadata cleanup follows the draft: deleting a draft
  deletes its evidence metadata rows too (the demo labels this in
  the confirm dialog).

---

## 7. Security notes (see `docs/SECURITY_THREAT_MODEL.md`)

- Browser storage (IndexedDB / the demo's local store) is **not**
  described as fully secure anywhere in the app or docs. It is a
  convenience copy on the user's own device.
- Sensitive fields (UTR, beneficiary, last-4) are protected by
  application-layer AES-256-GCM (FLAG F5) with the F9 widening queued
  (migration 0002, unapplied — no live Postgres). The local copy does
  not weaken that: the same field-level rules apply, and sensitive
  values are never logged.
- Evidence file names can themselves be sensitive (e.g. a screenshot
  named with an account number). File names are shown to the owning
  user only, never logged, and never sent anywhere except the
  owning case's sync.
- No authenticated response is cached (§5). No secrets, OTPs, or
  tokens are stored locally (§1.2).

---

## 8. What the demo implements vs the production target

| Behaviour | Demo (artifact) | Production target |
|---|---|---|
| Drafts persist locally | Yes — app's own demo storage, survives reload | IndexedDB `drafts` store |
| Evidence metadata | Yes — name/type/size/time per case, add + remove | IndexedDB `evidence` store + signed-URL upload (§2.4) |
| Online/offline indicator | Yes — banner + header state, manual toggle to simulate offline | Browser `online`/`offline` events + failed-fetch detection |
| Pending-sync status | Yes — per draft and per evidence item | Outbox + sync worker (§4) |
| Retry on reconnect, no duplicates | Yes — retry button + auto-retry on reconnect; idempotency keys carried on every op | Same, against the live API |
| Conflict handling | Rule recorded (§4.4); cannot occur single-device demo | Last-write-wins with user notice + `conflict_backup` |
| Service-worker caching | App shell offline via the artifact runtime | Explicit SW with §5 allow/deny lists |
| File bytes upload | No — metadata only, labelled as such | Signed-URL flow (§2.4) |

---

## 9. Tests (Phase 4)

- Validation re-probe (server action, not just the wizard):
  amount `"0"` → rejected; UTR `"bad utr!!"` → rejected; valid draft
  → saved; partial draft (amount only) → saved. (Phase 3 fix
  regression check.)
- Evidence: disallowed type (e.g. `.exe` / `application/x-msdownload`)
  → rejected; oversize image (> 10 MB) → rejected; valid image/PDF/
  audio metadata → saved and listed on the case; remove → gone from
  the list.
- Offline: go offline (simulated toggle) → draft still saves, shows
  "Saved on this phone"; evidence metadata still saves; banner shows
  offline; go back online → retry → status becomes "Synced", and no
  duplicate case or evidence item appears (same idempotency key,
  one server record).
- No unverified numbers or statutory sections appear in any new copy.

**Not tested (no live backend):** real IndexedDB in a production
build, real service-worker cache behaviour, real signed-URL upload,
real multi-device conflict. Stated honestly in the acceptance record.
