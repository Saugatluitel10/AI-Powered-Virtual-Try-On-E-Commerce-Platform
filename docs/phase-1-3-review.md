# Phase 1–3 quality review

This review applies to the merged Phase 3 baseline, not the archived cloud integrations.

| Scope   | Review and acceptance gate                                                                                                                                                                                                                                                                                                                                     |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phase 1 | Pinned Node/pnpm, frozen install, lint/type-check/build, legacy code checks, geometry tests, real MediaPipe CPU inference with a fixture and blank-image rejection in CI. Pose Lab is a proof of concept, not a garment fitting feature.                                                                                                                       |
| Phase 2 | 34 locally illustrated products, five Nepali collections, NPR pricing, English/Nepali copy, responsive catalogue and filters, keyboard interactions, cart and five simulated payment paths in the browser suites. Fixed untranslated sold-out label, made cart failures recoverable and filled empty related-product sections with matching collection pieces. |
| Phase 3 | Local migrations, repeatable seed/reset, role and ownership enforcement, password hashing/session rotation, profile and photo storage, transactional inventory, DB persistence across a Next.js restart. Future wishlist, wardrobe, review and try-on tables are prepared, not implemented UIs.                                                                |

## Corrected edge cases

- Shared browser cookies can change when another tab signs in. A client account
  assertion prevents stale UI requests from reading or mutating the new account.
  A non-sensitive cross-tab invalidation marker and focus/session check refresh
  the UI. The server cookie, not the assertion, authenticates the request.
- Checkout compares the expected product/size/quantity/unit-price quote to the
  database before any stock decrement. Mismatches reject without placing an order;
  insufficient stock rolls back the whole transaction. The order ID in the
  confirmation URL identifies the exact committed order; lookup is owner-only.
- Login attempts are reserved before password verification, expired sessions
  are purged at issuance, and credential changes use conditional database writes.
  JSON and photo requests have bounded streaming reads.
- Seed generates Prisma client explicitly. Setup and reset use the same seed.
- Added regression tests for stale accounts, oversize bodies, changed quotes,
  inventory rollback, exact confirmation IDs and a shared-browser account switch.

## Verification

Visually reviewed the preceding merged baseline’s 25 responsive Chromium screenshots
(home, product, catalogue, cart, checkout, sign-in and registration). The review
found an empty related-product section for Dhaka Topi; the section now falls back
to products sharing its collections and hides when there are no matches.

The root `pnpm check`, `pnpm check:legacy`, fresh setup/reset and the CI
workflow are the acceptance gates. The CI run attached to the review PR is
the record of actual automated browser results. Physical webcam, visual
evaluation on the presentation laptop and a human Nepali copy review should
still be performed before the final demo. No paid services or real payment
credentials are needed. Public hosting is outside the current security scope.

Phase 4 should build the actual garment fitting workflow on the existing local
Pose Lab and SQLite foundations; do not represent the current landmark proof
of concept as finished virtual try-on.

## Follow-up audit after PR #13

- Phase 1: Pose Lab clears the previous canvas on a new selection and releases
  and resets its detector when leaving the page, so a restored page can
  initialize the local model again. Garment fitting remains Phase 4.
- Phase 2: sold-out detail pages now explicitly indicate unavailable sizes;
  common API error messages have Nepali translations. Logout failures have
  visible feedback and can be retried. Firefox and WebKit storefront,
  keyboard dialog, COD and bilingual confirmation smoke tests supplement the
  existing Chromium suite (not a claim of physical Safari/iOS device testing).
- Phase 3: changes to the same account's cart trigger refreshes in other tabs.
  Checkout keeps the reviewed quote, and the existing server comparison rejects
  stale orders. Concurrent cart refreshes are serialized, and catalogue stock
  refreshes after orders, stock conflicts and focus changes.
- Admin aggregates now use the same role-guarded API in the overview instead of
  embedding a potentially stale snapshot in a server-rendered route. Restored
  browser pages recheck the active session.
- Order history links to the owner-only exact receipt, with delivery details,
  line items, subtotal, delivery fee and payment status.
- Avatar upload fully decodes a supported static image, enforces the 2 MB and
  20 megapixel limits, resizes to 512 px, strips metadata and re-encodes to WebP.
  Existing valid image records are not migrated. Tests reject malformed and
  oversized-pixel uploads, verify normalized dimensions and photo removal.
- Acceptance runs on the actual PR revision. Physical webcam and human Nepali
  language review are still manual demo-machine checks, not hidden failures.
