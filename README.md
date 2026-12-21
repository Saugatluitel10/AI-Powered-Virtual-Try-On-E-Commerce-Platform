# prashna.clo

A zero-cost, local-first Nepali fashion e-commerce Bachelor's final-year
project. The supported edition is a **local demonstration**, not a live store:
products and images are bundled, accounts and shopping data use browser
storage, and online payments are simulations.

## Requirements

- Node.js **24.11.1** (see `.node-version`; Node 24.x >= 24.11.1).
- pnpm **11.9.0** (pinned in `package.json`).
- Current Chrome or Chromium-based Edge recommended. Automated browser acceptance
  uses Chromium; Firefox and Safari have not been independently verified.
- Around 2 GB free disk space for dependencies.
- Internet access only for the initial dependency install and optional MediaPipe
  asset setup. No service subscription, API key, database, or GPU is required.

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
pnpm dev
```

If Corepack is unavailable, install pnpm 11.9.0 using its official installation
instructions. Open [http://localhost:3000](http://localhost:3000).
No `.env` file, API service or database migration is needed for shopping.
For the production build:

```bash
pnpm build
pnpm --filter frontend start
```

The build uses Webpack to avoid requiring Turbopack's internal development
worker ports in restricted build environments.

### Demo account

- Email: `demo@prashna.clo`
- Password: `Demo@123`

Registration also works locally. Passwords use salted PBKDF2-SHA-256 hashes;
this is an academic browser-only account system, not server-side access
control. Accounts do not sync across browsers. Cart and order storage are
currently browser-wide; Phase 3 will make them account-specific. Use only
fictional data; signing out does not remove stored data.

### Core features

- 34 bundled products with filters, search, sorting, product detail and NPR pricing.
- Persistent shopping cart, local checkout and order history.
- Clearly labelled simulated Fonepay, eSewa, Khalti, card and Cash on Delivery.
- Camera capture and JPEG, PNG, WebP upload in Style Match.
- Local image colour analysis and explainable catalogue matching.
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
sources, and records asset hashes. `pnpm pose:check` checks those hashes
without internet. Generated assets are not committed. Retain the runtime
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

## Verification commands

```bash
pnpm lint          # frontend ESLint
pnpm type-check    # frontend TypeScript
pnpm test          # frontend tests, legacy backend mock tests and pose geometry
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
See the [review and demo checklist](docs/phase-1-2-review.md) and
[GitHub Actions](https://github.com/Saugatluitel10/AI-Powered-Virtual-Try-On-E-Commerce-Platform/actions)
for results on the current revision.

## Accessing the demo on another device

Start the frontend on all interfaces:

```bash
pnpm --filter frontend exec next dev --hostname 0.0.0.0 --port 3000
```

On a device connected to the same Wi-Fi, the displayed network IP can be
used to access the server. However, camera access **and Web Crypto used by
local authentication** require a secure browser context. Plain HTTP on a
LAN IP may fail. For a reliable demo use localhost on the laptop, or set up
a trusted local HTTPS address on the other device; do not weaken browser
security or send passwords or photographs over insecure connections.
Accounts and data are browser-specific. The image-upload option is available
when camera capture is unavailable.

If port 3000 is already used, run:

```bash
pnpm --filter frontend exec next dev --port 3001
```

## Project roadmap

| Phase | Scope |
|---|---|
| 1 — Stabilisation | Reproducible tooling, CI, architecture, actual local MediaPipe Pose Lab proof of concept |
| 2 — Nepali storefront | Bilingual responsive catalogue, shopping views and original local imagery |
| 3 — Local persistence | SQLite, seeded catalogue, server-side authentication and account-specific data |
| 4 — Virtual try-on | Integrate browser MediaPipe and garment placement; validate realistic limitations |
| 5 — Recommendations | Refine transparent local style matching and sizing guidance |
| 6 — Shopping completion | Persistent orders, wishlist and simulated payment workflow |
| 7 — Local administration | Catalogue, inventory, order and user management |
| 8 — Final demo | End-to-end acceptance, evaluation, project documentation and presentation |

Phase 1 and Phase 2 have been merged. The review is a pre-Phase-3 quality gate;
future phases are planned, not implemented features. The final demonstration
must distinguish garment overlay from photorealistic try-on, and simulated
payments from real payment integrations.

## Architecture / future phases

Read [docs/architecture.md](docs/architecture.md) for the current architecture,
planned SQLite persistence, MediaPipe/Canvas strategy, and inventory of
disconnected features. The older Express, FastAPI and SDK/embed implementations
remain available for reuse. Historical cloud configuration is in
[docs/legacy/](docs/legacy/README.md). It should not be used to run the demo.

## Troubleshooting

- If install fails, verify Node/pnpm versions and retry with the committed lockfile.
- If private/browser-local data disappears, check that the same browser profile
  and origin are being used. Clear site data to reset the demo.
- If camera permission is denied, use Upload Photo or enable permission on a
  localhost/trusted HTTPS origin.
- If Pose Lab cannot load the model, run `pnpm pose:setup`, then `pnpm pose:check`.
- If optional cloud integrations fail, they are outside the supported local
  runtime. Do not add production credentials merely to run this demo.
