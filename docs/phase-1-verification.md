# Phase 1 verification — 21 December 2026

Baseline: GitHub `main` commit `31f31142c899a7d55ce83c3bdd856b90d9ae40b9`.
The 277 tracked files were reconstructed from GitHub because direct Git cloning
was unavailable. Every original file matched its Git blob SHA-1 before edits.
Changes were prepared in a local snapshot, validated in PR #9, and subsequently merged into main. The local results below are historical; see the automated acceptance evidence for later results.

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
automatic paid-service deployment. The pull-request workflow additionally runs real browser shopping and pose inference acceptance checks. The updated workflow passed on main, including after Phase 2.

## Historical local environment limitations and manual acceptance

- The local environment denied TCP listening on 127.0.0.1:3000, so browser-level
  shopping/camera testing and a live Pose Lab check could not be performed.
- The optional official MediaPipe model/runtime download failed because DNS
  resolution for storage.googleapis.com was unavailable. `pnpm pose:check`
  correctly reports missing assets. At that point, no model accuracy or inference timing was
  claimed. Geometry tests alone do not prove actual MediaPipe detection. The later CI run below does.
- On a normal internet-connected development machine, run `pnpm pose:setup`,
  `pnpm pose:check`, and `pnpm dev`. Visit `/pose-poc/index.html`, select
  a clear consented image, run Detect pose, verify real landmark output and
  torso overlay, then disconnect internet and repeat. Verify that an image
  without a detectable torso returns a helpful error.
- Legacy cloud services, live payments, and databases were not started.
  SQLite-backed data isolation and production-style authentication are Phase 3,
  not implemented in this phase.

## Phase 1 exit criterion

Tooling/source/architecture stabilisation and the proof-of-concept code are
implemented. Actual browser/model acceptance subsequently passed in GitHub
Actions. This validates pose detection, not garment fitting or accuracy on a
representative population.

## Automated browser acceptance

The CI frontend job installs a pinned Playwright Chromium in a temporary directory, downloads the MediaPipe project sample photo and pinned assets, starts the built app, then runs `scripts/phase1-browser-smoke.mjs`. It blocks non-local browser requests, verifies the demo login, shopping, simulated eSewa payment, order persistence, actual 33-landmark output and blank-image rejection. No user photo or payment credential is needed.

## Latest merged Phase 1–2 baseline evidence

On main commit `7667582996bc5fd20b40bb61a11a47e4ec476224`,
[CI run 50782773701](https://github.com/Saugatluitel10/AI-Powered-Virtual-Try-On-E-Commerce-Platform/actions/runs/50782773701)
passed all three jobs: 22 frontend, 125 backend and 4 pose geometry tests,
frontend/legacy builds, lint and type checks, real 33-landmark inference
(197 ms in that specific runner), blank-image rejection and responsive shopping.
The inference check used a published MediaPipe sample image, not personal data.
No external browser requests were observed in the acceptance scripts.
Real hardware camera testing and cross-browser checks remain demo-machine
acceptance items. See [Phase 1–2 review](phase-1-2-review.md).
