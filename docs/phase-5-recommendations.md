# Phase 5 — Local size and style recommendations

## Run and demonstrate

1. Update the repository and run `pnpm db:setup` to migrate and seed the existing SQLite database. No paid API, training dataset, or external AI service is needed.
2. Sign in with a demo account. Under Profile enter manually measured chest/bust, waist and hips in centimetres; save or delete. Reload to verify persistence.
3. Open a product, inspect the product/variant size chart, enter or edit measurements and select the suggested size. Add to cart only after explicitly selecting a size. Sold-out sizes are never recommended.
4. Open an eligible product's Try On; the same measurement guidance and complementary items are available. The preview itself does not measure the body or prove fit. 
5. Open Style Match, choose the catalogue section, garment category, occasion, maximum budget, colour, style and size. Try Dashain, Tihar, wedding, traditional, casual and formal. An optional photo can be uploaded or captured; inspect the colour analysis and ranking reasons. Choose products or try on eligible items.
6. Inspect Complete the Look on a product or in the fitting room. It offers individually compatible categories, not a generated or physically fitted outfit.
7. Set an impossible budget to verify the empty state and reset preferences.

## Data and privacy

- Additive migration adds a nullable JSON size range field to each Variant, kept by the existing variant's product-specific key. Repeatable seed backfills missing ranges without overwriting existing charts, stock or account details.
- Illustrative catalogue charts use distinct ranges for garment category, size convention and catalogue section; they are not verified brand sizing or physical garment dimensions. One-size accessories lack suitable body charts.
- The existing BodyProfile relation stores three optional measurements through authenticated GET/PUT/DELETE /api/profile/measurements. User identity is derived from the session, stale-account headers are checked, inputs must be finite numbers from 40 to 250 cm or null, and extra keys are rejected. No image or pose landmarks are accepted. Account deletion cascades to the profile.
- Guest measurement input and style preferences are temporary UI state, not browser-wide permanent data. Saved body profiles are local account data. Photos remain in the browser.

## Algorithms

**Size**: select in-stock variants with valid per-size ranges; use the legacy interval scoring formula (1 at midpoint, 0.7 at boundary, reduced outside). Average supplied relevant measures and prefer a full range match. If no candidate fits all supplied relevant measurements, show no match rather than picking a misleading nearest size. Missing relevant measurements or near-equal scores produce a tentative result. Show the actual measurement and interval for each scored dimension. This is a deterministic heuristic, not a calibrated probability, learned size model or garment-fit guarantee.

**Style**: classify visible pixels in a 40 × 40 central image crop into broad colour buckets and use the mode, with average lightness indicating tone. This reduces background influence and avoids blending dissimilar colours into an unrelated colour, but it is not segmentation and lighting still matters. No filename, gender, body type, skin-tone inference or photo is required. Filter catalogue section, garment category, maximum budget and requested size strictly; exclude sold-out variants/products. Rank by selected occasion (+5), selected colour (+4; photo colour only if no explicit colour), photo tone pairing (+2), explicit style (+3) and satisfied explicit hard filters (+1 each). Ties retain catalogue order. Show reason labels and score; fallback options are labelled as such.

**Complete the Look**: exclude the selected product, sold-out products and incompatible section/category pairs; allow unisex items. Rank compatible garment type (+5), shared collection (+4), and shared style (+3), preserving catalogue order for ties. Suggestions remain individual products and add-to-cart is server-authoritative.

## Verification

- Local TypeScript, ESLint, frontend unit and SQLite integration tests, migration/seed and webpack production build.
- GitHub CI includes `scripts/phase5-browser-smoke.mjs` testing saved profile, size selection, cart, fitting-room link, festival filters, no-match/empty states, mobile/desktop overflow and deletion. The updated Phase 1–2 browser smoke verifies photo errors clear analysis without hiding preference-only recommendations.
- Physical browser/photograph quality, human Nepali copy review and final user evaluation are separate demo machine checks; no paid services or experimentally validated fit claims.
