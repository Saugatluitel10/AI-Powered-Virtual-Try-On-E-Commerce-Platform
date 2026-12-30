import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_PRODUCTS } from "@/data/demo-products";
import {
  demoSizeChart,
  EMPTY_MEASUREMENTS,
  parseChartRow,
  recommendSize,
  scoreMeasurement,
  type SizeChartRow,
} from "@/lib/size-recommendation";
import {
  completeLook,
  DEFAULT_PREFERENCES,
  matchesOccasion,
  rankProducts,
} from "@/lib/recommendations";
import { analyzePixelSample } from "@/lib/style-matching";

const rows: SizeChartRow[] = [
  { size: "S", ranges: { bustCm: [82, 88], waistCm: [64, 70] } },
  { size: "M", ranges: { bustCm: [88, 94], waistCm: [70, 76] } },
];
test("size recommendations prefer a full fit, respect stock, and never confidently guess", () => {
  const input = { bustCm: 91, waistCm: 73, hipsCm: null };
  const result = recommendSize(input, rows, ["S", "M"]);
  assert.equal(result.status, "matched");
  assert.equal(result.size, "M");
  assert.equal(recommendSize(input, rows, ["S"]).status, "no-match");
  assert.equal(recommendSize(input, rows, []).status, "no-chart");
  assert.equal(recommendSize(EMPTY_MEASUREMENTS, rows, ["M"]).status, "missing");
  assert.equal(recommendSize({ ...input, waistCm: null }, rows, ["M"]).status, "uncertain");
  assert.equal(
    recommendSize({ bustCm: 88, waistCm: 70, hipsCm: null }, rows, ["S", "M"]).status,
    "uncertain",
  );
  assert.equal(recommendSize({ ...input, waistCm: 150 }, rows, ["S", "M"]).status, "no-match");
  assert.equal(
    recommendSize({ ...input, bustCm: Infinity, waistCm: null }, rows, ["M"]).status,
    "missing",
  );
});
test("size chart ranges and scoring boundaries", () => {
  assert.equal(scoreMeasurement(85, [82, 88]), 1);
  assert.equal(scoreMeasurement(82, [82, 88]), 0.7);
  assert.equal(scoreMeasurement(79, [82, 88]), 0);
  assert.equal(parseChartRow("M", { bustCm: [90, 90], waistCm: [70, 60] }), null);
  assert.equal(demoSizeChart("ONE_SIZE", "unisex", "accessories"), null);
  assert.ok(demoSizeChart("32", "mens", "bottoms")?.ranges.waistCm);
  assert.notDeepEqual(demoSizeChart("M", "mens", "tops"), demoSizeChart("M", "womens", "tops"));
});
test("preference filters are strict and scored reasons track actual matches", () => {
  const results = rankProducts(DEMO_PRODUCTS, {
    ...DEFAULT_PREFERENCES,
    section: "mens",
    category: "tops",
    size: "M",
    budget: 3000,
    color: "black",
  });
  assert.ok(results.length);
  for (const { product, reasons } of results) {
    assert.equal(product.gender, "mens");
    assert.equal(product.garmentType, "tops");
    assert.ok(product.sizes.includes("M"));
    assert.ok(product.price <= 3000);
    assert.ok(reasons.includes("size") && reasons.includes("budget"));
  }
  assert.equal(rankProducts(DEMO_PRODUCTS, { ...DEFAULT_PREFERENCES, budget: 0 }).length, 0);
  assert.equal(
    rankProducts(
      DEMO_PRODUCTS.map((p) => ({ ...p, sizes: [] })),
      DEFAULT_PREFERENCES,
    ).length,
    0,
  );
  for (const occasion of ["dashain", "tihar", "wedding", "traditional", "casual", "formal"]) {
    const matches = rankProducts(DEMO_PRODUCTS, { ...DEFAULT_PREFERENCES, occasion });
    assert.ok(matches.length && matchesOccasion(matches[0].product, occasion));
    assert.ok(matches[0].reasons.includes("occasion"));
  }
});
test("deterministic scores, explicit colour over photo and stable ties", () => {
  const source = DEMO_PRODUCTS.filter((p) => p.sizes.length);
  const result = rankProducts(
    source,
    { ...DEFAULT_PREFERENCES, occasion: "", color: "black" },
    { color: "white", tone: "balanced" },
    34,
  );
  assert.ok(result[0].reasons.includes("colour"));
  assert.ok(result.every((r) => !r.reasons.includes("photo")));
  assert.ok(result.every((r, i) => i === 0 || r.score <= result[i - 1].score));
  assert.deepEqual(
    rankProducts(source, { ...DEFAULT_PREFERENCES, occasion: "" }).map((r) => r.product.id),
    source.slice(0, 6).map((p) => p.id),
  );
});
test("complete look excludes selected, sold-out and incompatible items", () => {
  const base = DEMO_PRODUCTS.find((p) => p.garmentType === "tops")!;
  const items = completeLook(DEMO_PRODUCTS, base);
  assert.ok(items.length);
  assert.ok(
    items.every(
      ({ product }) =>
        product.id !== base.id &&
        product.sizes.length &&
        ["bottoms", "accessories", "outerwear"].includes(product.garmentType!) &&
        (product.gender === base.gender || product.gender === "unisex" || base.gender === "unisex"),
    ),
  );
  assert.equal(completeLook([base], base).length, 0);
});
test("dominant colour uses buckets instead of averaging unrelated colours", () => {
  const data = new Uint8ClampedArray([
    255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 255, 255, 0, 255, 0, 0,
  ]);
  assert.equal(analyzePixelSample({ data }).color, "red");
});
