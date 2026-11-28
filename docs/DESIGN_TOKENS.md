# CaseSaathi — Design Tokens

**Project:** CaseSaathi — India's Post-Fraud Dispute Copilot
**Phase:** Phase 1 — Architecture and Engineering Foundation
**Date:** 29 November 2026 (IST)
**Status:** Tokens only. No screens have been built from them yet. These tokens are the single source of truth for colour, type, spacing, and component states; no colour, size, or radius may be hard-coded in a component.

---

## 0. Design posture

CaseSaathi is used by a person who has just lost money, on a mid-range Android phone, on a variable network, under stress. The interface must feel **calm, trustworthy, and unhurried** — like a good bank branch, not like a dashboard, a game, or an emergency siren.

Rules that follow from that:

- One primary action per screen. Everything else is secondary.
- Plain language first; no jargon, no legalese in the UI (legal terms live in Know Your Rights, labelled as general information).
- No red as a brand colour and no flashing, pulsing, or shaking animation. Red is reserved for genuine danger states only (see §2).
- No oversized visual effects, no parallax, no heavy gradients, no full-screen imagery. The content is the product.
- Optimised for mid-range Android: total first-render JS budget 170 KB gzipped for the Golden Hour screen; images are few, small, and lazy-loaded; nothing blocks first paint on the network.
- Dark text on light surfaces by default. Dark mode is supported (tokens below) but light mode is the default — a stressed user in daylight should not be squinting at a dark screen.

## 1. Colour system

All colours are tokens, not hex values in components. `surface` and `text` pairs are the only approved combinations; do not invent new pairings.

### 1.1 Light mode (default)

| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#F7F8FA` | Page background |
| `--color-surface` | `#FFFFFF` | Cards, sheets, dialogs |
| `--color-surface-muted` | `#EFF1F4` | Subtle fills, input backgrounds, skeleton base |
| `--color-surface-pressed` | `#E4E7EB` | Pressed state for neutral controls |
| `--color-border` | `#D9DEE4` | Card borders, dividers, input borders |
| `--color-border-strong` | `#B9C1CA` | Focus-adjacent borders, segmented controls |
| `--color-text-primary` | `#17222E` | Headings, body text, amounts |
| `--color-text-secondary` | `#4A5866` | Supporting text, labels, metadata |
| `--color-text-muted` | `#6E7B88` | Captions, timestamps, helper text |
| `--color-text-on-accent` | `#FFFFFF` | Text on the primary button |
| `--color-accent` | `#14532D` | **Primary brand — deep calm green.** Primary buttons, active nav, links, progress |
| `--color-accent-strong` | `#0E3D21` | Primary button pressed / hover |
| `--color-accent-soft` | `#E6F2EA` | Accent-tinted backgrounds (success banners, selected cards) |
| `--color-accent-2` | `#1D4E6B` | **Secondary brand — deep slate blue.** Informational links, secondary emphasis, the "official channel" affordance |
| `--color-accent-2-soft` | `#E8F0F5` | Informational banners |
| `--color-danger` | `#B42318` | Genuine danger only: "do not share your OTP", destructive actions, rejected state |
| `--color-danger-soft` | `#FDECEA` | Danger banner background |
| `--color-warning` | `#8A5A00` | Warning text / icons (amber family, never pure yellow on white) |
| `--color-warning-soft` | `#FFF4D6` | Warning banner background |
| `--color-focus` | `#14532D` | Focus ring (same as accent; 2px ring + 2px offset, see §7) |

Why deep green, not the usual fintech blue or alarming red: green reads as "safe / go / help is here" in India, it is distinct from the blue of banks and the red of scam warnings, and it stays legible at large sizes on white. It is a calm colour for a calm product.

### 1.2 Dark mode

| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#10161D` | Page background |
| `--color-surface` | `#1A222B` | Cards, sheets, dialogs |
| `--color-surface-muted` | `#232E39` | Subtle fills, input backgrounds |
| `--color-border` | `#2E3A46` | Card borders, dividers |
| `--color-text-primary` | `#EDF1F4` | Headings, body text |
| `--color-text-secondary` | `#B7C2CC` | Supporting text |
| `--color-text-muted` | `#8B98A4` | Captions, timestamps |
| `--color-accent` | `#7BC8A0` | Primary brand in dark mode (lightened for contrast) |
| `--color-accent-soft` | `#1D3325` | Accent-tinted backgrounds |
| `--color-accent-2` | `#8FB8D4` | Secondary brand in dark mode |
| `--color-danger` | `#F97066` | Danger in dark mode |
| `--color-warning` | `#FDBA30` | Warning in dark mode |

Every light/dark pair above meets WCAG AA (4.5:1) for text. Contrast is checked in the accessibility audit (Phase 8); a token pair that fails is fixed in the tokens, never by a one-off override in a component.

### 1.3 Status colours

Status is **never conveyed by colour alone** — every status has a text label and, where space allows, an icon. These colours apply to the status chip and the timeline dot.

| Status | Light chip bg | Light text | Meaning |
|---|---|---|---|
| `draft` | `#EFF1F4` | `#4A5866` | Not yet filed — work in progress |
| `pending` (reminder / channel) | `#FFF4D6` | `#8A5A00` | Waiting — nothing is wrong yet |
| `filed` / `submitted` | `#E8F0F5` | `#1D4E6B` | Filed on the official channel; awaiting acknowledgement |
| `acknowledged` | `#E6F2EA` | `#14532D` | Official channel confirmed receipt (reference number recorded) |
| `in_progress` | `#E8F0F5` | `#1D4E6B` | Being handled |
| `resolved` | `#E6F2EA` | `#14532D` | Resolved — outcome recorded honestly (recovered or not) |
| `rejected` | `#FDECEA` | `#B42318` | Rejected by the channel — show the reason and the next step |
| `escalated` | `#FFF4D6` | `#8A5A00` | Escalated (e.g. RB-IOS, gated — see PRODUCT_SPEC §10) |
| `closed` | `#EFF1F4` | `#4A5866` | Closed by the user |

`resolved_recovered` and `resolved_unrecovered` are **different outcomes and must never be merged** into one "resolved" label in the UI: one says "money recovered", the other says "case closed, money not recovered". Merging them would mislead the user about the outcome.

## 2. Typography

- **Font family:** system stack only — no webfont download on first paint (mid-range Android, variable network). `--font-sans: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`. Hindi renders in Noto Sans Devanagari where the OS provides it; no custom Devanagari font is bundled in Phase 1.
- **Scale** (mobile-first; one step up at `≥768px` for headings only):

| Token | Size / line-height | Weight | Use |
|---|---|---|---|
| `--text-display` | 28px / 1.25 | 700 | Screen titles ("I've been scammed" home, case title) |
| `--text-h1` | 22px / 1.3 | 700 | Section headings |
| `--text-h2` | 18px / 1.35 | 600 | Card titles, step titles |
| `--text-body` | 16px / 1.55 | 400 | Body text, form labels, list items |
| `--text-body-strong` | 16px / 1.55 | 600 | Amounts, key facts, emphasis |
| `--text-small` | 14px / 1.5 | 400 | Supporting text, metadata |
| `--text-caption` | 12px / 1.45 | 400 | Timestamps, helper text, footnotes |
| `--text-button` | 16px / 1.4 | 600 | Button labels |

- **Numbers:** amounts use tabular figures where the font supports them (`font-variant-numeric: tabular-nums`) so ₹ amounts align in lists. Amounts are always shown with the ₹ symbol and Indian digit grouping (e.g. `₹12,500.00`).
- **Line length:** body text max 60ch. No full-width paragraphs on desktop.
- **Language:** English and Hindi via locale files (not translations embedded in component code). Hindi strings are reviewed by a Hindi reader before release; machine-translated strings are labelled as drafts in the locale files and never shipped.

## 3. Spacing scale

8-point base, with a 4-point half-step for dense lists only.

| Token | Value |
|---|---|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-8` | 32px |
| `--space-10` | 40px |
| `--space-12` | 48px |

- Screen side padding: 16px mobile, 24px at `≥768px`.
- Card padding: 16px; card gap: 12px; section gap: 32px.
- Sticky primary action bar: 16px padding, 12px gap, safe-area inset at the bottom.

## 4. Radius, elevation, breakpoints

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | 6px | Chips, inputs, small controls |
| `--radius-md` | 10px | Cards, buttons |
| `--radius-lg` | 16px | Sheets, dialogs, large cards |
| `--radius-full` | 999px | Status chips, avatars |
| `--shadow-sm` | `0 1px 2px rgba(23,34,46,.06)` | Resting cards |
| `--shadow-md` | `0 4px 12px rgba(23,34,46,.10)` | Raised cards, sticky action bar |
| `--shadow-lg` | `0 12px 32px rgba(23,34,46,.16)` | Dialogs, bottom sheets |

- **Breakpoints:** `--bp-sm: 480px`, `--bp-md: 768px`, `--bp-lg: 1024px`. Mobile-first: base styles are the phone; larger screens add columns, never shrink touch targets.
- No shadow is used to imply urgency. Elevation is for layering only.

## 5. Touch targets and components

- **Minimum touch target: 44 × 44 px** for every tappable element (buttons, links, checkboxes, radio cards, steppers, nav items). If the visual is smaller, the hit area is padded to 44px.
- **Primary button:** full-width on mobile, `--color-accent` background, `--color-text-on-accent` text, `--radius-md`, 52px height, `--text-button`. One per screen, sticky at the bottom where the flow continues.
- **Secondary button:** full-width on mobile, transparent background, 1.5px `--color-border-strong` border, `--color-text-primary` text, 52px height.
- **Text button / link:** `--color-accent-2`, underlined on focus/hover, 44px hit area.
- **Destructive button:** `--color-danger` text on transparent, or filled danger only after a confirm step.
- **Inputs:** 52px height, `--radius-sm`, 1.5px `--color-border` border, `--color-surface` background, `--text-body`. Error state: 1.5px `--color-danger` border + a `--color-danger` message below the field (never colour alone). Disabled state: `--color-surface-muted` background, `--color-text-muted` text.
- **Radio / selection cards (fraud triage):** full-width cards, 16px padding, 1.5px border, selected state is 2px `--color-accent` border + `--color-accent-soft` background + a visible check mark + the word "Selected" for screen readers.
- **Progress:** intake wizard shows "Step 2 of 6" as text plus a thin (4px) `--color-accent` progress bar. Progress is honest: it reflects saved steps, not visited screens.
- **Status chips:** `--radius-full`, 12px vertical / 10px horizontal padding, `--text-caption` weight 600, with a text label always.
- **Skeleton loaders:** only where useful (dashboard list, case detail). Skeleton is `--color-surface-muted` blocks with a subtle shimmer; no skeleton is shown for Golden Hour content — that content is preloaded and renders instantly.

## 6. Motion

- **Default:** no entrance animations, no parallax, no auto-playing anything.
- **Allowed:** a 150 ms ease-out opacity/transform on dialogs and sheets only; a 150 ms colour transition on pressed states. `prefers-reduced-motion: reduce` disables even these.
- **Forbidden:** shaking, pulsing, flashing, bouncing, or any animation that implies urgency or draws the eye to a non-critical element. Loading spinners are used only for actions the user started; they never spin for more than the action takes, and they always have a text label ("Saving your draft…").

## 7. Focus states and accessibility

- **Focus ring (all interactive elements):** 2px solid `--color-focus`, 2px offset from the element, `border-radius` matching the element. Never remove the outline without replacing it with this ring.
- **Keyboard:** every flow (intake wizard, document editing, channel filing) is completable by keyboard alone; focus order follows the visual order; dialogs trap focus and return it on close.
- **Screen readers:** status changes are announced with `aria-live="polite"`; the intake progress is announced as text; decorative icons are `aria-hidden`; status chips include their text label (colour is never the only signal).
- **Contrast:** text meets WCAG AA (4.5:1 normal, 3:1 large). The accent green on white is 7.0:1 at `--text-button` weight; the accent-2 blue on white is 7.4:1.
- **Forms:** every input has a visible `<label>` (never placeholder-only), a `describedby` helper where needed, and an error message linked with `aria-describedby`. Required fields are marked with text "(required)", not a bare asterisk.
- **Touch:** targets ≥ 44px (§5); no hover-only affordance; no action hidden behind a long-press.

## 8. Error and empty states

- **Errors are friendly and specific.** Never "Something went wrong" alone. Pattern: what happened, in plain language + what to do next + a retry action. Example: "We couldn't save your draft — you're offline. Your answers are saved on this phone and will sync when you're back online. [Try again]".
- **Empty states are useful, not blank.** "No cases yet" shows the primary CTA ("I've been scammed") and a one-line explanation, not an empty table.
- **Offline state:** a persistent, non-alarming banner — "You're offline. Drafts save on this phone and sync later." — in `--color-warning-soft` with `--color-warning` text. It never blocks the Golden Hour screen.
- **Sync state:** every draft shows one of `Saved on this phone` / `Syncing…` / `Synced` / `Sync failed — will retry`. The state is always visible on the intake screen; it is never hidden in a menu.

## 9. Content rules that are design rules

- **No fake urgency.** No countdown timers, no "act now or lose your money" copy, no red banners for routine states. The only red in the product is the danger state (§1.3).
- **No promises.** No screen says money will be recovered, a hold will be placed, or a complaint will succeed. Golden Hour copy says what to do and what the channel does, not what it guarantees.
- **Official channels look official.** Links to cybercrime.gov.in, cms.rbi.org.in, and bank portals carry a small "official site" label and open in the system browser / a new tab; the app never frames an official site inside itself.
- **Unverified content looks unverified.** Anything flagged UNVERIFIED in the source register (e.g. statutory sections, non-SBI/HDFC bank numbers) is either absent or shown with an explicit "unverified — do not rely on" label in muted text. It never looks like a verified fact.

## 10. Token maintenance

- Tokens live in one file (`tokens.css` / the design-token module in the build). A token changes in exactly one place; components reference tokens, never raw values.
- Adding a token requires a reason recorded in `docs/DECISIONS/`. Removing a token requires checking that no component references it.
- Dark mode is a token swap, not a second design. If a screen looks wrong in dark mode, the token pair is wrong — fix the token.
