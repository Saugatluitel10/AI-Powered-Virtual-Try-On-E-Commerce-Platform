# prashna.clo

A zero-cost, local-first Nepali fashion e-commerce Bachelor's final-year
project. The supported edition is a **local demonstration**, not a live store:
the catalogue, accounts, carts, inventory and orders live in a local SQLite
database; images are bundled locally and online payments are simulations.

## Requirements

- Node.js **24.11.1** (see `.node-version`; Node 24.x >= 24.11.1).
- pnpm **11.9.0** (pinned in `package.json`).
- Current Chrome or Chromium-based Edge recommended for MediaPipe. Automated
  acceptance uses Chromium for the full demo, and Firefox and WebKit for
  storefront, checkout and bilingual smoke checks. Physical Safari and phone
  hardware are separate manual checks.
- Around 2 GB free disk space for dependencies.
- Internet access only for the initial dependency install and MediaPipe asset setup
  (required for the fitting room; optional if you only demonstrate shopping). No service subscription, API key, external database server, or GPU is required.
- Native SQLite adapter: install a C/C++ build toolchain (Xcode Command Line Tools,
  Linux build-essential, or Windows C++ build tools) if the prebuilt binary is unavailable.

## Install and run

From the repository root:

```bash
# If using nvm:
nvm install 24.11.1
nvm use 24.11.1

# Set up the pinned package manager (if not already installed):
corepack enable
corepack install --global pnpm@11.9.0
node --version
pnpm --version

pnpm install --frozen-lockfile
pnpm db:setup
pnpm pose:setup
pnpm pose:check
pnpm dev
```

If Corepack is unavailable, install pnpm 11.9.0 using its official installation
instructions. Open [http://localhost:3000](http://localhost:3000).
No `.env` file or separate API service is required. The two pose commands prepare the real model and WASM for AI-assisted fitting; after this first setup the supported demo runs without an internet connection. `db:setup` generates the Prisma client, applies committed SQLite migrations and seeds the catalogue.
For the production build:

```bash
pnpm pose:check
pnpm build
pnpm --filter frontend start
```

The build uses Webpack to avoid requiring Turbopack's internal development
worker ports in restricted build environments.

### Demo accounts

| Role          | Email               | Password    |
| ------------- | ------------------- | ----------- |
| Customer      | `demo@prashna.clo`  | `Demo@123`  |
| Administrator | `admin@prashna.clo` | `Admin@123` |

Use fictional details only. Registration always creates a customer. The
administrator can access a read-only overview from Profile; full admin CRUD
is Phase 7. Passwords use bcrypt (cost 12). Server-issued opaque session
cookies are HttpOnly, SameSite=Strict, expire after seven days, and are
Secure on HTTPS. Only token hashes are stored in SQLite. Logout revokes the
session; changing a password revokes prior sessions. This is a local academic
demo, not a hardened public-hosting environment.

### Database commands and privacy

```bash
pnpm db:generate   # generate Prisma client
pnpm db:migrate    # apply committed migrations (non-destructive)
pnpm db:seed       # generate client + repeatable seed after migration; keeps stock/passwords
pnpm db:setup      # migrate + generate + seed
pnpm db:reset      # DESTRUCTIVE: reset database and reseed fictional demo data
```

The default database is `apps/web/.local/prashna.sqlite` (ignored by Git).
To use a separate database, set `PRASHNA_DATA_DIR` to an absolute local
directory for both the setup commands and application process. Do not reuse
the legacy PostgreSQL `DATABASE_URL`. No cloud services are invoked.

- Profile allows editing delivery details, changing password, and uploading
  or removing a private JPEG/PNG/WebP photo (2 MB and 20 megapixels maximum).
  New uploads are decoded, resized to at most 512 px per side, stripped of
  metadata and stored as private WebP SQLite BLOBs. Only the owner may read them.
  Earlier valid photos remain readable.
- Profile account deletion requires the password and removes the account and
  its dependent records from the active database. Backups and SQLite disk
  remnants may retain information; for a full demo reset stop the server,
  remove private backups and reset/delete the local database.
- Phase 2 browser accounts/orders are intentionally not imported because they
  were browser-wide and have no trustworthy ownership. Clear old site data
  manually if desired; clearing cookies does not delete the SQLite database.
- To back up, stop the server and copy the private data directory. Never commit
  the database or share it with personal photos or credentials.
- See [Phase 3 design and verification](docs/phase-3-database.md).

### Core features

- 34 bundled products with filters, search, sorting, product detail and NPR pricing.
- Persistent shopping cart, local checkout and order history with reopenable receipts.
- Same-account tabs refresh cart and stock; checkout protects the reviewed quote
  and rejects changes before creating an order.
- Clearly labelled simulated Fonepay, eSewa, Khalti, card and Cash on Delivery.
- AI-assisted 2D virtual fitting room with real browser MediaPipe inference, six dedicated garment illustrations, manual alignment, before/after comparison and private history.
- Camera still capture and bounded JPEG, PNG, WebP upload in Style Match and fitting room.
- Local image colour analysis, preference-based style ranking, account-specific body measurements, size guidance and complementary-item suggestions.
- Responsive desktop, tablet and mobile experience.

No real transaction or delivery is processed. For the card option, use a
fictional name, **4242 4242 4242 4242**, expiry **12/30** and CVV **123**.
Never enter real card details. Demo card values are not persisted or sent.
The Style Match feature is deterministic image analysis and matching, not a
generative AI model or a virtual garment fitting system.

## Phase 2 storefront

The storefront features five Nepali collections, 34 demo products, original locally bundled editorial imagery, responsive shopping pages, and English/Nepali language switching. See [design and image provenance](docs/phase-2-design.md). Multi-size items
require explicit size selection before adding to the cart. Language switching
is designed to preserve active form values and preferences.

## Phase 1 Pose Lab (optional)

The technical proof of concept uses a real pretrained MediaPipe Pose
Landmarker Lite model and local WebAssembly runtime. Its purpose is to
validate body landmarks and torso geometry before implementing garment
placement in Phase 4.

One-time setup, requiring internet access and a system `tar` command:

```bash
pnpm pose:setup
pnpm pose:check
pnpm dev
```

Open [http://localhost:3000/pose-poc/index.html](http://localhost:3000/pose-poc/index.html).
Choose a consented front-facing photograph with shoulders and hips visible,
then click **Detect pose**. A successful result shows actual model landmarks,
a torso outline, image-pixel spans and elapsed inference time. Try an image
with no detectable person to confirm the low-confidence state. Disconnect the
internet and repeat once local setup is complete.

The setup pins `@mediapipe/tasks-vision@0.10.21` and the version-1 float16
Pose Landmarker Lite model, downloads them from the official distribution
sources. `pnpm pose:check` verifies the fixed SHA-256 digests for the model, runtime bundle and both SIMD/non-SIMD WASM pairs, plus the installed manifest, without internet. Generated assets are not committed. Retain the runtime
licence and review the [model documentation and attribution](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker)
before redistributing model or runtime files. The Pose Lab does not estimate
real-world measurements, fit clothes, or create photorealistic outputs.

Without the optional assets, the lab explains the setup error; the default
shopping experience is unaffected.

The CI workflow includes a headless Chromium acceptance test for the complete
local shopping flow, simulated eSewa checkout, and real Pose Lab inference
(including blank-image rejection), using only same-origin browser requests.
See [Phase 1 verification](docs/phase-1-verification.md) for current results
and outstanding acceptance checks.

## Phase 4 — AI-assisted virtual fitting room

The fitting room at `/try-on` uses the same pinned local MediaPipe Pose
Landmarker Lite model and WASM runtime as Pose Lab. First install the
application and seed SQLite, then (once, while online):

```bash
pnpm db:setup
pnpm pose:setup
pnpm pose:check
pnpm dev
```

Open the fitting room from the navigation or a supported product's **Try On**
link. Upload a JPEG, PNG or WebP photograph (maximum 6 MB/20 megapixels;
minimum 200 × 200, maximum 8192 pixels per side, aspect ratio no more than 8:1); alternatively capture a still from the camera on localhost
or trusted HTTPS. Use a frontal, well-lit, single-person photo showing both
shoulders and hips. See landmark analysis and compare before/after; use the
alignment sliders if necessary. The automatic placement also follows the projected hip centre. Save and Download always export the clean After view, even when the Before or Landmarks view is open. Six original transparent garment illustrations
cover T-shirts, shirts, jackets, sweatshirts and two Nepali kurtas. Only those
products expose Try On. The illustrations approximate the catalogue, not its
exact fabric, physical measurements, or full outfit. Unlike generative garment
replacement, this does not remove existing clothing, simulate drape, or
guarantee fit. The optional foreground hand mask is a conservative approximation.

After setup no internet is required for the pose model or the store. Original photos and landmarks remain in browser memory. Explicit **Save preview locally** saves only
the rendered preview as a private, bounded WebP BLOB (up to 20 previews per
account). The saved preview contains the customer's likeness; use only photos
you have permission to use. Download or delete from **Try-on history**; account
deletion also removes its active records, although backups may retain copies.
Clear the input photo or leave the page to discard the unsaved preview. Starting a new upload or camera attempt clears the previous preview. Camera streams stop on capture, cancellation, tab hiding, or navigation.
Continuous video inference is intentionally not exposed; camera capture uses
the same validated still-photo pipeline as upload.

Runtime: [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe)
(Apache-2.0 project; preserve license/notice); pretrained model:
[official model documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker).
The runtime and model are installed locally rather than redistributed in Git.
Original garment SVGs were authored for this project.

See [Phase 4 technical/demo checklist](docs/phase-4-try-on.md) for tests,
fixture attributions, and current verification status.

## Phase 5 — Size and style recommendations

Run `pnpm db:setup` after updating to apply the additive size-chart migration and
backfill existing variants. Existing stock, accounts and passwords are retained.
Open **Profile** to enter chest/bust, waist and hip measurements in centimetres.
They are optional; save or delete them from your private local account. Guests can
enter measurements temporarily in the product/fitting-room interface.
Product-specific variant charts are **illustrative demo body-measurement ranges**,
not manufacturer measurements. Fit guidance compares available charted sizes,
explains each matching measurement and marks incomplete/tied results as tentative.
If no available size matches, it does not invent a recommendation. A photograph
never supplies body measurements.

Open **Style Match** to choose catalogue section, garment type, occasion (including
Dashain, Tihar, wedding and traditional), budget, colour, style and available size.
Photos are optional; the browser uses colour buckets in the central image region,
not garment segmentation or demographic inference. Explicit preferences take
precedence over colour analysis. Recommendations show reasons and ranking points;
the selected section, category, budget and size are strict filters. Colour, style
and occasion are ranking signals. Preferences are session-local and never sent
to an external service. **Complete the Look** ranks complementary garment
categories and shared collections on product and try-on pages. Cards link to
products, size selection/cart and eligible try-on. No model retraining or paid API
is involved. The rules cannot establish physical fit or assemble a verified outfit.

See [Phase 5 design and verification](docs/phase-5-recommendations.md).

## Verification commands

```bash
pnpm lint          # frontend ESLint
pnpm type-check    # frontend TypeScript
pnpm test          # frontend and temporary SQLite integration tests, legacy mock tests and pose geometry
pnpm build         # frontend production build
pnpm check         # all of the above
pnpm check:legacy  # legacy backend/package TypeScript checks and SDK/embed builds
pnpm build:all     # all buildable workspace packages
```

The legacy Python integration can be linted/compiled without installing its
AI dependencies:

```bash
cd apps/ai-service
python3 -m venv .venv
# macOS/Linux: source .venv/bin/activate
# Windows: .venv\Scripts\activate
python -m pip install ruff==0.16.9
ruff check app src scripts
python -m compileall -q app src scripts
```

CI runs these checks without production credentials; no cloud deployment is
triggered. It also downloads the optional pinned assets and runs actual MediaPipe
inference and responsive Chromium shopping acceptance. The Phase 1–2 review
adds regression coverage for the remaining simulated payment options, checkout
language-switch state, size selection and Style Match upload/camera capture.
Phase 3 tests migrate and seed a temporary SQLite database, exercise authentication,
permissions, data isolation, and restart persistence. Phase 4 tests verify the asset manifest, anchor geometry, preview bounds, metadata stripping, quota, deletion and account separation. Browser checks exercise real inference, three sample photographs, missing-asset recovery, comparison, bilingual state, camera stills and restart persistence. The browser workflow restarts the Next.js server against the same database.
See the [Phase 1–4 audit and demo checklist](docs/phase-1-4-review.md) and
[GitHub Actions](https://github.com/Saugatluitel10/AI-Powered-Virtual-Try-On-E-Commerce-Platform/actions)
for results on the current revision.

## Accessing the demo on another device

Start the frontend on all interfaces:

```bash
pnpm --filter frontend exec next dev --hostname 0.0.0.0 --port 3000
```

On a device connected to the same Wi-Fi, the displayed network IP can be
used to access the server. However, camera access and browser cryptography require a secure browser context. Plain HTTP on a
LAN IP may fail. For a reliable demo use localhost on the laptop, or set up
a trusted local HTTPS address on the other device; do not weaken browser
security or send passwords or photographs over insecure connections.
Accounts are stored on the local server and sessions are browser-specific. The image-upload option is available
when camera capture is unavailable.

If port 3000 is already used, run:

```bash
pnpm --filter frontend exec next dev --port 3001
```

## Project roadmap

| Phase                    | Scope                                                                                    |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| 1 — Stabilisation        | Reproducible tooling, CI, architecture, actual local MediaPipe Pose Lab proof of concept |
| 2 — Nepali storefront    | Bilingual responsive catalogue, shopping views and original local imagery                |
| 3 — Local persistence    | SQLite, seeded catalogue, server-side authentication and account-specific data           |
| 4 — Virtual try-on       | Integrate browser MediaPipe and garment placement; validate realistic limitations        |
| 5 — Recommendations      | Refine transparent local style matching and sizing guidance                              |
| 6 — Shopping completion  | Extend existing orders and simulated payments; implement wishlist and wardrobe           |
| 7 — Local administration | Catalogue, inventory, order and user management                                          |
| 8 — Final demo           | End-to-end acceptance, evaluation, project documentation and presentation                |

Phases **1–5** are implemented on the local-demo path. Phase 4 has passed real-model browser acceptance, including three test photographs and all six garment assets ([merged Phase 4 CI](https://github.com/Saugatluitel10/AI-Powered-Virtual-Try-On-E-Commerce-Platform/actions/runs/52448745227)). The follow-up audit adds regression coverage and usability/privacy improvements; consult its CI for the exact revision. Phases 6–8 are planned; see the Phase 5 verification notes for the current checks. The final demonstration must distinguish an illustrated 2D overlay from photorealistic try-on, and simulated payments from real payments. Physical webcam, visual fitting quality and human Nepali copy review remain demo-machine checks.

## Architecture / future phases

Read the [Phase 1–4 quality review](docs/phase-1-4-review.md) for current scope, regression checks and outstanding demo-machine checks. The [Phase 1–3 review](docs/phase-1-3-review.md) is historical.

Read [docs/architecture.md](docs/architecture.md) for the current architecture,
SQLite persistence, MediaPipe/Canvas strategy, and inventory of
disconnected features. The older Express, FastAPI and SDK/embed implementations
remain available for reuse. Historical cloud configuration is in
[docs/legacy/](docs/legacy/README.md). It should not be used to run the demo.

## Troubleshooting

- If install fails, verify Node/pnpm versions and retry with the committed lockfile.
- If the local database is unavailable, run `pnpm db:setup` and check the
  data directory and permissions. Sign in with the same account; clearing
  browser storage will not reset shopping data.
- If camera permission is denied, use Upload Photo or enable permission on a
  localhost/trusted HTTPS origin.
- If Pose Lab or fitting room cannot load the model, run `pnpm pose:setup`, then `pnpm pose:check` and reload. If a garment asset fails to load, select Retry.
- For a reliable demo, use a well-lit single-person photo facing the camera, with shoulders and hips in frame. The fitting room does not estimate clothing sizes from photographs.
- If optional cloud integrations fail, they are outside the supported local
  runtime. Do not add production credentials merely to run this demo.
