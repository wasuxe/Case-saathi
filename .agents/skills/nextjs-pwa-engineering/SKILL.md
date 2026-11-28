# nextjs-pwa-engineering

## Purpose

Define how the CaseSaathi frontend and PWA are built to the production target (Next.js App Router, TypeScript strict, Tailwind CSS), and how that target maps to the build produced in this environment (a hosted web app / artifact fullstack with its own storage and server — not Next.js + Prisma + Postgres + Firebase on Vercel out of the box). Keep the two honest and separate.

## When it should be invoked

- Before setting up or changing the app scaffold, routing, state, API routes, or PWA configuration.
- Before adding offline support, sync, notifications, or installability.
- Before any delivery that describes what the app is — the demo-vs-live form must be named first.

## Technical rules

- **Production target stack.** Next.js using App Router; TypeScript with strict mode; Tailwind CSS; accessible component architecture; mobile-first responsive design. Backend: Next.js server-side API routes, TypeScript, server-side validation, structured error handling, rate limiting. No separate Python backend unless a documented architectural benefit exists. Use maintained, compatible package versions; verify current documentation before installing major dependencies.
- **This environment's build.** The build produced here is a hosted fullstack web artifact with its own storage/server. It is not a Next.js project on Vercel. Do not claim otherwise. Do not describe artifact storage as PostgreSQL, artifact auth as Firebase Auth, or artifact hosting as Vercel. Document the gap in `docs/ARCHITECTURE.md` and in the first sentence of every delivery (demo / prototype / simulation / live).
- **PWA.** Maintained Workbox-compatible service-worker integration; Web App Manifest; offline fallback; installability; IndexedDB for offline draft persistence; network-aware synchronisation; background sync where supported. **Do not cache authenticated case API responses in a public service-worker cache.**
- **Offline intake.** Draft persistence in IndexedDB (not localStorage for the complete intake workflow); connectivity detection; retry-based sync; idempotent upload and sync operations; conflict handling; clear sync status; safe local draft cleanup.
- **Performance.** Instant usable first render for Golden Hour content (preload essential content; do not block on API calls). Skeleton loaders only where useful. Optimised for mid-range Android devices and variable networks. Avoid unnecessary animations and oversized visual effects.
- **State and data.** Server state is fetched, not guessed; loading, empty, error, and success states are explicit on every screen. No fake data presented as real: the demo starts empty unless a labelled sample is explicitly marked as a sample.
- **Localisation.** English and Hindi via proper localisation (locale files), not translations embedded in component code.
- **Environment.** Secure environment validation at startup; secrets only as server-side variables; never in `NEXT_PUBLIC` variables or client code.

## Required inputs

- The screen or feature to build, with its module number (01–09) and acceptance criteria.
- Whether the target is the production Next.js build or this environment's artifact build — the answer changes what may be claimed.
- The API contract (or a note that it is pending schema confirmation).

## Expected outputs

- Working screens/routes with loading, empty, error, and success states.
- PWA manifest + service worker (or, in the artifact build, the platform's equivalent, labelled as such).
- A demo-vs-live note for the feature: what works inside the build vs what still needs a real account/token/server.

## Validation criteria

- Builds without errors; no console errors on the primary journey.
- Works on a phone-width viewport with no horizontal overflow and touch targets large enough to tap reliably.
- Offline: intake draft survives a reload without connectivity and syncs on reconnect (tested, not assumed).
- Installability / manifest checks pass where the platform supports them.
- Every delivery names its form (demo/prototype/live) in the first sentence.

## Things it must never do

- Never call a build ready, live, connected, or working in an outside app when only a simulated screen inside the build exists.
- Never present artifact storage as PostgreSQL, or simulated OTP as a real SMS.
- Never cache authenticated responses in a public service-worker cache.
- Never use localStorage as the intake persistence mechanism.
- Never ship a screen without its error and empty states.
