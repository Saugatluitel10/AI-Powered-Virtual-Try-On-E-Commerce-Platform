import assert from "node:assert/strict";
import { test } from "node:test";
import { isValidDemoCard, normalizeNepaliDigits } from "../demo-checkout";

test("Nepali numerals normalize without changing other characters", () => {
  assert.equal(normalizeNepaliDigits("९८००००००००"), "9800000000");
  assert.equal(normalizeNepaliDigits("०१२३४५६७८९"), "0123456789");
});
test("only the fictional checkout card fixture is accepted", () => {
  const valid = {
    name: "Demo Shopper",
    number: "4242 4242 4242 4242",
    expiry: "12/30",
    cvv: "123",
  };
  assert.equal(isValidDemoCard(valid), true);
  assert.equal(isValidDemoCard({ ...valid, number: "abcdefghijklmnop" }), false);
  assert.equal(isValidDemoCard({ ...valid, number: "4111111111111111" }), false);
  assert.equal(isValidDemoCard({ ...valid, expiry: "00/30" }), false);
  assert.equal(isValidDemoCard({ ...valid, cvv: "999" }), false);
  assert.equal(isValidDemoCard({ ...valid, name: " " }), false);
});
