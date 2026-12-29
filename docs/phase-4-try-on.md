# Phase 4 — pose-guided virtual fitting room

## Architecture

1. Validate local still photo bytes, dimensions and simple exposure/contrast; decode and downsample to at most 1024 pixels on the long side. Camera capture uses the same normalized still-image path.
2. Lazily load the pinned Tasks Vision runtime and real Pose Landmarker Lite (CPU, IMAGE mode) from `/pose-poc/assets`. Detect up to two people and reject ambiguous/non-frontal poses or unreliable shoulder/hip landmarks.
3. Convert detected normalized coordinates to image pixels. Shoulder midpoints, widths, hip midpoints and projected torso height determine garment translation, rotation and scaling. Manual adjustments are relative to shoulder width. These are not real-body measurements.
4. Render one of six local, original transparent SVG illustrations on Canvas, with a conservative optional foreground-hand mask. Before, after and landmark views render separately; export always renders the clean garment result.
5. On explicit save, validate and re-encode the preview image on the local Next.js server. The SQLite migration preserves existing records and adds a nullable image BLOB. History queries only completed rows owned by the current session. Downloads require authentication, and deletion is owner-scoped.

## Setup and acceptance

Run `pnpm db:setup`, `pnpm pose:setup`, `pnpm pose:check`, then `pnpm dev`.
Run `pnpm lint`, `pnpm type-check`, `pnpm test`, and `pnpm build`.
The CI workflow includes `scripts/phase4-browser-smoke.mjs`, using real inference and blocking all non-local browser requests. It checks supported/unsupported products, invalid input, fake-device camera capture (without fabricated results), actual garment rendering and switching, before/after, analysis, manual alignment, download, save, mobile width, restart persistence, cross-account access denial and deletion. The second photo can reasonably be rejected when pose/visibility does not meet fitting-room requirements; no result is fabricated.

Fixtures are downloaded at test setup, not bundled with the product:
- [Google MediaPipe sample pose image](https://storage.googleapis.com/mediapipe-assets/pose.jpg), the official sample used in the upstream demo and Phase 1 smoke tests; use for testing only, do not redistribute.
- [Tadasana](https://commons.wikimedia.org/wiki/File:Tadasana.jpg), Hindisign, CC BY-SA 4.0 ([license](https://creativecommons.org/licenses/by-sa/4.0/)); tested as a challenging pose, not used in storefront or demonstration artifacts.

For manual acceptance use several consented frontal photographs and separately
test a cropped, dark, multiple-person, or side-on photo. Verify each garment
on a desktop and phone, turn off external networking after setup, and ensure
the web app still loads its local model and assets. Try physical camera capture
on the actual demonstration laptop. Do not commit customer photos or previews.

## Limitations and verification status

This is a 2D pose-guided overlay, not photorealistic garment replacement.
Existing clothing may remain visible, arm/cloth drape is not reconstructed,
and foreground hand restoration is approximate. Kurtas represent the upper
garment, not the entire set. Camera supports still-image capture, not automatic
continuous live fitting. Save is capped at 20 previews per user; no cloud
services or API keys are required.

The Phase 4 code and automated acceptance suite are supplied for CI verification.
The local execution environment disconnected during implementation; do not
claim a successful build, real inference or physical-camera checkout until
the relevant tests pass. See the current pull request's CI status.
