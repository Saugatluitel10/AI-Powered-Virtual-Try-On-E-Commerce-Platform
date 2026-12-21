# Phase 2 — Nepal-inspired storefront

## Design
Warm ivory paper, crimson, charcoal and muted gold; a geometric Dhaka-inspired
border; editorial images with brick courtyards and carved Newari timber.
Reusable CSS tokens and components provide consistent inputs, buttons, panels,
skeletons, empty states and dialog interactions. No web font download is required.

All catalogue products retain stable IDs and NPR prices. The four new products
are illustrated demo inventory, not actual stock: Crimson Festive Kurta,
Ivory Daura Suruwal, Heritage Dhaka Topi and Golden Wedding Kurta. Collections
are linked to actual catalogue entries and can combine with existing filters.

English and Nepali are selectable in the header, persisted by locale cookie.
The review replaces a full browser reload with a Next.js refresh to retain
local form state. Multi-size product cards direct shoppers to size selection.
Product names, descriptions, main shopping controls, authentication, checkout
and order pages have bilingual copy. Brand names and payment provider names
remain unchanged. Nepali copy is student-demo content and should be proofread
by a Nepali speaker before publication.

Original synthetic campaign and new product imagery is stored locally in
public/editorial and public/products. See image provenance notes below.
No remote image requests or new paid integrations are needed.

Phase 2 does not implement physical garment fitting, real stock, live order
fulfilment, real payment processing or production-grade authentication.

### Image provenance

All 21 existing catalogue image paths were replaced with original AI-generated
product illustrations in Phase 2, retaining URLs for existing carts. Four new
traditional item photographs and one campaign photograph were generated for
this academic project. Images depict fictional models/stock and are not
evidence of real suppliers or garments. The source contact sheets were split
into individual JPEGs and optimized locally. Previous images remain available
in Git history; no licence claim is made about those previous images.

### Verification

The merged Phase 2 baseline passed Chromium acceptance at 1440×1000,
768×1024 and 390×844; the script checks page overflow, image decoding,
collection navigation, filters, search, cart, checkout, locale and registration.
The [25 screenshot artifact](https://github.com/Saugatluitel10/AI-Powered-Virtual-Try-On-E-Commerce-Platform/actions/runs/50782773701/artifacts/17430380439)
is available for independent visual review. Automated layout checks do not
replace a human visual review or Nepali copy proofreading.
