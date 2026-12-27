# Phase 3 — local SQLite, authentication and persistence

Baseline: Phase 1–2 merged main (0e499dd60c0e6c0337d7823592802c8ccbe1fac7).
The supported runtime is Next.js (no separate API application). Prisma
7.8.0 and @prisma/adapter-better-sqlite3 7.8.0 use local SQLite; bcryptjs 3.0.3
hashes passwords with cost 12. Versions are pinned in the workspace lockfile.
The historic PostgreSQL/Express and FastAPI code remains disconnected.

## Relational design

```mermaid
erDiagram
    User ||--o{ Session : owns
    User ||--o| Cart : owns
    User ||--o{ Order : places
    Category ||--o{ Product : classifies
    Product ||--o{ Variant : offers
    Variant ||--o| Inventory : stock
    Cart ||--o{ CartItem : contains
    Variant ||--o{ CartItem : selects
    Order ||--o{ OrderItem : snapshots
    Order ||--o| Payment : simulates
    User ||--o| BodyProfile : owns
    User ||--o{ TryOnSession : owns
    User ||--o{ WishlistItem : owns
    User ||--o{ WardrobeItem : owns
    User ||--o{ Review : writes
    Product ||--o{ TryOnSession : references
    Product ||--o{ WishlistItem : references
    Product ||--o{ WardrobeItem : references
    Product ||--o{ Review : receives
```

Product IDs/categories, names and translations, collections, metadata, NPR
prices and image paths are imported from the 34-item existing fixture.
Each size has a variant and initial stock of 25. Repeated seeds preserve
existing stock and user passwords. Body profiles, try-on sessions, wishlists,
wardrobes and reviews are schema foundations; no incomplete UI or private
API for those features is exposed. Order items snapshot product information
and prices even if the catalogue later changes.

## API contract

| Endpoint                            | Method             | Access                                                   |
| ----------------------------------- | ------------------ | -------------------------------------------------------- |
| /api/products                       | GET                | Public catalogue and available sizes                     |
| /api/auth/register, /api/auth/login | POST               | Public; registration always CUSTOMER                     |
| /api/auth/session                   | GET                | Current safe user or null                                |
| /api/auth/logout                    | POST               | Revokes presented session                                |
| /api/cart                           | GET, POST          | Authenticated user's cart only                           |
| /api/orders                         | GET, POST          | Authenticated user's orders; optional id filter          |
| /api/profile                        | GET, PATCH, DELETE | Authenticated user's profile; deletion requires password |
| /api/profile/password               | POST               | Current password required; revoke prior sessions         |
| /api/profile/avatar                 | GET, POST, DELETE  | Private owner-only local image                           |
| /api/admin/summary                  | GET                | ADMIN only                                               |

The local administrator overview at /local-admin independently checks role
on the server. Full inventory and catalogue management is Phase 7. Session
tokens are cryptographically random, stored only as hashes with expiration
and delivered to the client in HttpOnly, SameSite=Strict cookies. On HTTPS
the cookies are Secure. Mutation handlers reject cross-origin requests.
Input schemas reject unexpected ownership, roles and price overrides. Browser
requests include an expected account ID to prevent stale-tab action on a newly
signed-in account. The server still authenticates using the HTTP-only cookie.
JSON and avatar bodies have streaming size limits. New avatar uploads are
fully decoded with Sharp (already resolved in the Next.js lockfile), limited to
20 megapixels, resized to 512 px and re-encoded as metadata-free static WebP. Login
has a bounded in-process failure throttle, not distributed rate limiting.
No raw payment credentials are accepted or stored; all methods are simulated.

Checkout performs a SQLite transaction and conditionally decrements stock,
computes totals and creates immutable order/payment snapshots, then clears
the owning cart. A submitted cart quote must match the authoritative database
cart before checkout; a changed quote or insufficient stock rolls back the
transaction. The confirmation URL identifies the committed order specifically.
An account-scoped unique request ID prevents duplicate
orders on a retry. No money is captured. Session, cart and order state
persist across processes and different browser profiles using the same account.

## Setup, reset and data deletion

See README. Use PRASHNA_DATA_DIR with an absolute directory if isolation
is needed; the default is apps/web/.local, ignored by Git. db:setup is safe
to repeat. db:reset destroys the active database contents then reseeds the
fictional catalogue and demo accounts. Close the application first. Local
profile deletion cascades user-owned data and sessions; image removal is
separate. Backups and SQLite disk remnants remain outside logical deletion.
No browser-only account/cart/order data is automatically imported or erased.

## Verification gates

- Fresh migration; repeat deployment and seed; clean reset.
- Real SQLite integration tests exercising Next.js handlers: password hashes,
  normalization, registration, roles, session expiry/revocation, cross-origin
  rejection, per-user cart and order isolation, authoritative totals,
  transactional inventory, idempotent checkout, profile edits, photo privacy,
  password rotation, account deletion and persistence in a reopened database
  and separate Node process.
- Chromium Phase 1/2 regression suite plus server-based payment checks and a
  Phase 3 registration/profile/password/admin/isolation smoke test. The CI
  workflow restarts the actual production server against the same SQLite file
  and verifies session, user details, cart and order history. The browser suite
  includes same-account cart synchronization, stale checkout quote rejection
  and reopening stored receipts. Firefox and WebKit test basic shopping,
  native cart keyboard dismissal and bilingual order confirmation.
- Run frozen install, lint, type-check, tests, production build and legacy checks.
- Refer to the PR and CI run for exact results. The physical webcam and human
  visual/Nepali review remain demo-machine checks.
