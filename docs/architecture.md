# Architecture and Phase 1 scope

## Supported local experience

`pnpm dev` and `pnpm build` target `apps/web`. Next.js serves the application,
local product images, and the optional browser Pose Lab. It requires neither
an API server nor an external database. The current browser storage is a demo
implementation, not an account security boundary.

| Area | Current implementation | Future phase |
|---|---|---|
| Account | Salted browser-local password hashes and session | Phase 3: server session and SQLite users |
| Product catalogue | Local TypeScript fixtures and bundled images | Phase 3: seeded products/variants |
| Cart and orders | Browser-local state and simulated payment | Phases 3 and 6: per-user data, stock, orders |
| Style Match | Pixel colour analysis and deterministic product scoring | Phase 5: richer ranking and size guidance |
| Pose Lab | Optional real MediaPipe on-device inference and image-pixel torso geometry | Phase 4: garment fitting |
| Admin | Existing legacy screens, redirected in demo | Phase 7: connected local admin |

## Planned local architecture (not implemented yet)

```
Browser (Next.js UI)
  ├── Local MediaPipe/WASM + Canvas  → pose landmarks and 2D garment alignment
  ├── Style/size recommendation algorithms
  └── Same-origin API / server session
        └── SQLite (users, products, variants, carts, orders, payments,
                     try-on sessions, wishlists, wardrobe, reviews)
            + private local image storage
```

In Phase 3 create a separate SQLite schema and migrations for the supported
application (e.g. `apps/web/prisma/`), using a tested Prisma version and SQLite
driver adapter. Keep the old PostgreSQL schema as reference. Persist only
necessary personal data, use server-side authorisation, and seed/reset using
fictional data. Do not silently merge the existing browser-wide cart/order
data into a new account. Port legacy API business rules and tested UI
components deliberately rather than enabling old routes wholesale.

The Pose Lab uses a pinned official MediaPipe Tasks Vision runtime and Pose
Landmarker Lite model. The one-time optional setup places runtime, WASM files,
model and checksums under `apps/web/public/pose-poc/assets/` (ignored by Git).
The proof of concept is accessible at `/pose-poc/index.html`; it is not linked
from the storefront until actual garment fitting is delivered. The image
stays in browser memory. Geometry operates in image pixels, not centimetres.
CPU inference avoids relying on a dedicated GPU.

## Legacy inventory

The following Next.js routes currently redirect in `apps/web/src/proxy.ts`
rather than exposing unfinished features. Keep them archived in place until
the implementation phase reconnects them to the local persistence layer:

| Routes / functions | Why inactive | Planned phase |
|---|---|---|
| /admin, /dashboard, /brand, /developers | Legacy Supabase/Express auth, SaaS and portal | 7 (local admin only) |
| /upload, /analysis, /try-on/history, /embed/tryon | Legacy cloud image/AI sessions | 4 |
| /wardrobe, /wishlist | Legacy API-backed state | 6 |
| /profile, /settings, /notifications, /onboarding | Legacy user API, email/quiz | 3/5/6 |
| /orders/[id], /checkout/esewa, /checkout/khalti, /checkout/stripe | Legacy order and real-payment routes | 6 |
| /auth/callback, /verify-email | Legacy hosted authentication | 3 (local sessions) |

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
  optional assets are downloaded, blank-image rejection and local shopping.
  Synthetic landmarks are used only in geometry unit tests.
- Responsive Chromium storefront and payment/Style Match regression scripts
  exercise the supported local demo; physical-camera and non-Chromium testing
  remain manual demo-machine checks.
- All real cloud deployments have been moved to `docs/legacy/` for reference.
