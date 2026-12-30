# Architecture — local SQLite edition

## Supported local experience

`pnpm dev` and `pnpm build` target `apps/web`. Next.js serves the application,
local product images, the browser fitting room and the optional diagnostic Pose Lab. It requires neither a separate API server nor an external database. Local Next.js
route handlers use Prisma 7.8 and SQLite.

| Area                 | Current implementation                                                             | Future phase                              |
| -------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------- |
| Account              | bcrypt password hashes and opaque server sessions                                  | Phase 7: user administration              |
| Product catalogue    | SQLite products, categories, variants and bundled local images                     | Phase 7: catalogue management             |
| Cart and orders      | Account-owned SQLite cart/order/payment, transactional stock and simulated payment | Phase 6: expanded order workflows         |
| Style Match          | Central-image colour buckets, preference-based ranking, complementary items and stock-aware size guidance | Phase 8: evaluation                        |
| Virtual fitting room | Local MediaPipe Pose Landmarker, Canvas, garment anchors and private previews      | Phase 8: demo evaluation                  |
| Admin                | Role-guarded read-only overview at /local-admin; legacy routes redirected          | Phase 7: full CRUD                        |

## Local architecture

```
Browser (Next.js UI)
  ├── Local MediaPipe/WASM + Canvas  → pose landmarks and 2D garment alignment
  ├── Deterministic Style Match and chart-based body-measurement guidance
  └── Same-origin API / server session
        └── SQLite (users, products, variants, carts, orders, payments,
                     body profiles, size charts, try-on sessions, wishlists, wardrobe, reviews)
            + private local image storage
```

Phase 3 introduced separate SQLite schema and migrations under
`apps/web/prisma/`. The legacy PostgreSQL schema remains reference-only.
The Next.js API enforces session and ownership checks for every private
route; server checkout takes delivery details, payment method, a request ID
and an expected cart quote. The quote detects changed prices or quantities;
only the database supplies authoritative totals. Checkout atomically updates stock,
creates order/payment snapshots and clears the user's cart. The browser
holds only transient UI state; no legacy browser-wide records are imported.
Profile images are private local BLOBs; new uploads are decoded and re-encoded
locally as bounded static WebP images, with metadata removed. Public product images remain bundled.
Private browser requests include an account assertion (not an authentication
credential), and session changes invalidate other open tabs.

See [Phase 3 database design](phase-3-database.md) for schema, routes and
verification. Try-on sessions now store explicitly saved WebP previews in a nullable private BLOB column; authenticated routes scope reads/writes/deletes to the owner. Other future entities remain unexposed until their phases.

The Pose Lab uses a pinned official MediaPipe Tasks Vision runtime and Pose
Landmarker Lite model. The one-time model setup places runtime, WASM files,
model and checksums under `apps/web/public/pose-poc/assets/` (ignored by Git).
The proof of concept remains accessible at `/pose-poc/index.html`. The storefront now exposes `/try-on` and `/try-on/history` for six dedicated garment assets. The original image stays in browser memory; only a user-selected saved composite is persisted. Geometry operates in image pixels, not centimetres.
CPU inference avoids relying on a dedicated GPU.

## Legacy inventory

The following Next.js routes currently redirect in `apps/web/src/proxy.ts`
rather than exposing unfinished features. Keep them archived in place until
the implementation phase reconnects them to the local persistence layer:

| Routes / functions                                                | Why inactive                                                     | Planned phase        |
| ----------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------- |
| /admin, /dashboard, /brand, /developers                           | Legacy Supabase/Express auth, SaaS and portal                    | 7 (local admin only) |
| /upload, /analysis, /embed/tryon                                  | Legacy cloud image/AI sessions; superseded by local fitting room | Archived             |
| /wardrobe, /wishlist                                              | Legacy API-backed state                                          | 6                    |
| /settings, /notifications, /onboarding                            | Legacy user API, email/quiz                                      | 3/5/6                |
| /orders/[id], /checkout/esewa, /checkout/khalti, /checkout/stripe | Legacy order and real-payment routes                             | 6                    |
| /auth/callback, /verify-email                                     | Legacy hosted authentication                                     | 3 (local sessions)   |

`apps/api` contains reusable Express routes, PostgreSQL Prisma models, test
suites, payment and storage interfaces, and BullMQ workers. Unit tests use
mocks; runtime startup, database migration, Redis and real payments are
**not** part of the local demo. Do not assume the historic cloud integration
runs just because its TypeScript compiles. In particular, Prisma runtime
connection/adapters, proper migration history, tenant and try-on ownership,
background job lifecycle and payment integrity require review if reused.

`apps/ai-service/app` is the canonical FastAPI service implementation;
`src` holds legacy alternate modules. `app/services/claude_service.py` and
`src/main.py` are compatibility imports so previously identical
implementations are not maintained twice. Provider-specific inference and
LLM code is optional and is not called by the local demo.

`packages/types`, `packages/config`, `packages/sdk` and `packages/embed` are
reusable or historical workspace packages. They are checked separately;
the SDK/widget is not an active local feature.

## Verification gates

- A single frozen pnpm lockfile, Node 24.11.1, pnpm 11.9.0.
- Required CI: frontend lint, type-check, tests, pose geometry tests and webpack build.
- Required legacy code-only CI: backend Prisma generation, TypeScript, unit tests,
  SDK/embed builds and Ruff/compile checks. No remote deploy is triggered.
- Required CI browser acceptance includes real CPU MediaPipe inference after pinned
  optional assets are downloaded, blank-image rejection, six garment overlays, local shopping, recovery and owned-preview persistence.
  Synthetic landmarks are used only in geometry unit tests.
- Responsive Chromium storefront and payment/Style Match regression scripts
  exercise the supported local demo. Firefox and WebKit smoke tests cover
  shopping and bilingual confirmation. Physical cameras, actual Safari devices
  and on-device MediaPipe performance remain manual checks.
- All real cloud deployments have been moved to `docs/legacy/` for reference.
