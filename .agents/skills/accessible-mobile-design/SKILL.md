# accessible-mobile-design

## Purpose

Make CaseSaathi usable by a stressed fraud victim on a mid-range Android phone on a variable network — calm, plain, large-target, screen-reader-safe, in English and Hindi — and keep it that way through a design-quality checkpoint on every screen.

## When it should be invoked

- Before designing or changing any screen, component, form, dialog, or status indicator.
- Before adding copy, colour, animation, or a new language.
- At the design-quality checkpoint for each module (use /taste as the frontend design-quality checkpoint where available).

## Technical rules

- **Design characteristics.** Modern, minimal, premium, highly readable, calm under stressful circumstances, mobile-first, accessible, consistent. It must feel like a trustworthy consumer financial-safety product, not a generic admin dashboard.
- **Design tokens.** Define and use: colour system, typography scale, spacing scale, border radius, elevation, component states, responsive breakpoints, focus states. No ad-hoc colours or sizes in components.
- **Touch and hierarchy.** Large touch targets; strong visual hierarchy; clear progress indication (one primary question per intake step, with the step shown); sticky primary actions where appropriate; clear status indicators (empty / pending / submitted / acknowledged / resolved / rejected — each visually distinct and text-labelled, never colour-only).
- **Forms.** Accessible forms: every input has a visible label (not placeholder-only), field-level validation with helpful explanations, friendly error messaging (what went wrong, what to do next), and focus states that are visible without a mouse.
- **Loading and dialogs.** Skeleton loaders only where useful; responsive dialogs that fit a phone screen without overflow; no dialog that traps a keyboard or screen-reader user without an escape.
- **Language.** English and Hindi via proper localisation (locale files), not translations embedded in component code. Copy is plain language, short sentences, no jargon. Educational content is labelled general information, not legal advice.
- **Performance and motion.** Optimised for mid-range Android devices and variable networks. Avoid unnecessary animations and oversized visual effects. Nothing in the design may block the Golden Hour first render.
- **Accessibility bar.** Keyboard-navigable; visible focus; sufficient contrast; screen-reader-safe status and progress announcements; no information conveyed by colour alone.

## Required inputs

- The screen or component to design/review, with its module number and user state (e.g. "just scammed, stressed, on mobile data").
- The copy (English + Hindi) it will display.
- The states it must handle (loading, empty, error, success).

## Expected outputs

- A screen/component that follows the design tokens, with all states designed.
- Copy reviewed for plain language and correct labelling (product reminder vs regulatory deadline; general information vs legal advice).
- A design-checkpoint note: what passed, what changed, what is still open.

## Validation criteria

- Phone-width viewport: no horizontal overflow, no clipped text, no unreachable button.
- Every form field has a label; every error tells the user what to do next.
- Status is understandable without colour (text label present).
- Automated accessibility checks pass; a manual keyboard + screen-reader pass is done before release.
- Hindi text renders correctly and is not truncated at phone width.

## Things it must never do

- Never design for desktop first and shrink it for mobile.
- Never use colour as the only way to convey status, urgency, or eligibility.
- Never hide a label inside a placeholder.
- Never embed translations inside component code.
- Never add animation or visual effects that delay the Golden Hour content or distract a stressed user.
- Never present a product reminder as a government deadline in copy or visual hierarchy.
