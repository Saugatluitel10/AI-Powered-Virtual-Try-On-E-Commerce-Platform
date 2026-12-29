import assert from "node:assert/strict";
import test from "node:test";
import { safeReturnPath } from "../safe-return-path";
test("auth preserves local fitting-room and product deep links only", () => {
  assert.equal(safeReturnPath("/try-on?product=demo-31"), "/try-on?product=demo-31");
  assert.equal(safeReturnPath("/shop#search"), "/shop#search");
  for (const value of [
    null,
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/\n/evil.test",
    "/a/..//evil.test",
    "javascript:alert(1)",
  ]) {
    assert.equal(safeReturnPath(value, "/shop"), "/shop");
  }
});
