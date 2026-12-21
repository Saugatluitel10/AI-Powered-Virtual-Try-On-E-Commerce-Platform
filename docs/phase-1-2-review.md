# Phase 1–2 quality gate

Baseline: merged main commit `7667582996bc5fd20b40bb61a11a47e4ec476224`.
[Baseline CI](https://github.com/Saugatluitel10/AI-Powered-Virtual-Try-On-E-Commerce-Platform/actions/runs/50782773701)
passed three jobs and 151 unit tests. The review adds checks rather than
expanding into Phase 3. Consult the review PR's actual checks for results
on the changed revision.

| Requirement | Evidence / review action |
|---|---|
| Phase 1 build, lint, types, dependencies | Pinned Node/pnpm, one frozen lockfile; mandatory CI with frontend and legacy checks |
| GitHub Actions repair | All three jobs green on merged baseline; no cloud deployment |
| Architecture, legacy inventory and broken imports | Architecture document, supported local routes separate from disconnected cloud features |
| SQLite preparation | Persistence plan and retained business rules; database implementation is Phase 3 |
| Real browser MediaPipe feasibility | 33 landmarks, blank-image rejection, local CPU model inference; no garment fitting yet |
| Zero-cost setup | Local assets and browser storage; no production credentials; initial downloads require internet |
| Phase 2 visual identity | Crimson/ivory/charcoal/gold, Dhaka border, Newari editorial, shared components |
| Catalogue and browsing | 34 products, five Nepali collections, NPR, real query/filter/sort and detail pages |
| Images | Original generated illustrative stock; 25 unique product images including variant reuse, one campaign image |
| Shopping and account views | Local login/registration, cart drawer, checkout, confirmation and order history |
| Bilingual support | Cookie-persisted EN/NE, localized catalogue; review uses refresh rather than reload |
| Responsive and accessible interactions | Three Chromium viewports, keyboard dialog dismissal, form labels, skeleton/empty/error states; not a comprehensive WCAG audit |
| Review fixes | Explicit size selection, fictional card validation, Nepali phone digits, guarded payment submission, stale camera/photo operation cleanup |
| Review browser tests | Remaining payment methods, validation, checkout state on language change, upload and fake-camera capture; eSewa already in Phase 1 test |

## Demo-machine acceptance checklist

- Run the README setup from a clean checkout, including the frozen install.
- Run the optional pose asset setup/check once, then repeat inference offline
  with a consented photo and a blank image. Manifest hashes detect changes
  since download; they are not an independently signed upstream manifest.
- Review desktop/tablet/mobile screenshots for readability and visual polish,
  and proofread Nepali copy. Chromium CI checks layout mechanically rather
  than replacing human review.
- Allow the laptop's actual camera, capture and analyse a photo, close the
  preview and confirm the hardware camera stops. Deny permission and use
  upload instead. CI uses a fake camera, not physical hardware.
- Use only fictional accounts, delivery information and sample card values.
  Try all five simulated payment options. No money or orders are sent to
  external providers.
- Prefer current Chromium for the demo. Safari and Firefox have not been
  independently tested. Camera and Web Crypto require localhost or HTTPS.

## Intentionally scheduled for later phases

Browser-wide cart/order data, browser-only credentials and sessions, stock,
admin and real account ownership are not production-ready. SQLite persistence
and account isolation are Phase 3. Pose Lab is a technical demonstration;
actual garment placement and sizing evaluation are Phase 4. Style Match
uses deterministic colour and catalogue rules, not generative AI. Existing
cloud and integration routes are retained but not supported in the local
demo. No payment gateway or delivery integration is required.
