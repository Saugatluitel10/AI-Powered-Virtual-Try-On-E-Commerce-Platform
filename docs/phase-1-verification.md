# Phase 1 verification — 21 December 2026

Baseline: GitHub `main` commit `31f31142c899a7d55ce83c3bdd856b90d9ae40b9`.
The 277 tracked files were reconstructed from GitHub because direct Git cloning
was unavailable. Every original file matched its Git blob SHA-1 before edits.
Changes were prepared in a local snapshot; main is left unchanged. An isolated validation branch is used for GitHub Actions; main is unchanged.

## Verified locally

| Command / check | Result |
|---|---|
| Node 24.11.1, pnpm 11.9.0 | Verified |
| Frozen pnpm install (pre-existing dependency cache, offline) | Passed; lockfile unchanged |
| Frontend ESLint and TypeScript | Passed |
| Frontend catalogue, session, cart, order, and recommendation unit tests | 21 passed |
| Legacy API Prisma client generation and TypeScript | Passed (no database connection) |
| Legacy API unit tests | 125 passed (mocked services) |
| Local pose geometry unit tests | 4 passed (synthetic coordinates, not model inference) |
| `pnpm build` | Passed with Webpack |
| Shared configuration and types type-checks | Passed |
| SDK and embed builds | Passed |
| `pnpm build:all` | 4/4 buildable packages passed |
| Ruff 0.16.9 lint | Passed |
| Python syntax compilation (local Python 3.13) | Passed |
| Pose lab JavaScript syntax | Passed |

The prior GitHub CI run failed on frontend/backend install and Ruff. Its old
job logs are no longer accessible. Node 20 was demonstrably incompatible with
the tested pnpm 11.9.0 package (engine requires >=22.13). CI now selects the
tested Node and pnpm versions, checks frontend tests and lint as mandatory,
checks the legacy code without starting cloud services, pins Ruff and avoids
automatic paid-service deployment. The pull-request workflow additionally runs real browser shopping and pose inference acceptance checks. Check the validation pull request for the results of the updated workflow.

## Unverified/manual acceptance

- The local environment denied TCP listening on 127.0.0.1:3000, so browser-level
  shopping/camera testing and a live Pose Lab check could not be performed.
- The optional official MediaPipe model/runtime download failed because DNS
  resolution for storage.googleapis.com was unavailable. `pnpm pose:check`
  correctly reports missing assets. No model accuracy or inference timing is
  claimed. The geometry tests do not prove actual MediaPipe detection.
- On a normal internet-connected development machine, run `pnpm pose:setup`,
  `pnpm pose:check`, and `pnpm dev`. Visit `/pose-poc/index.html`, select
  a clear consented image, run Detect pose, verify real landmark output and
  torso overlay, then disconnect internet and repeat. Verify that an image
  without a detectable torso returns a helpful error.
- Legacy cloud services, live payments, and databases were not started.
  SQLite-backed data isolation and production-style authentication are Phase 3,
  not implemented in this phase.

## Phase 1 exit criterion

Tooling/source/architecture stabilization and the proof-of-concept code are
implemented. The actual browser/model acceptance step must pass before
claiming the virtual try-on feasibility milestone as fully verified.

## Automated browser acceptance

The CI frontend job installs a pinned Playwright Chromium in a temporary directory, downloads the MediaPipe project sample photo and pinned assets, starts the built app, then runs `scripts/phase1-browser-smoke.mjs`. It blocks non-local browser requests, verifies the demo login, shopping, simulated eSewa payment, order persistence, actual 33-landmark output and blank-image rejection. No user photo or payment credential is needed.
