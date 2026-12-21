import test from "node:test";
import assert from "node:assert/strict";
import { torsoGeometry, visiblePoint } from "../../apps/web/public/pose-poc/geometry.mjs";

function points() {
  const landmarks = Array(33).fill(null);
  landmarks[11] = { x: 0.3, y: 0.25, visibility: 0.9 };
  landmarks[12] = { x: 0.7, y: 0.25, visibility: 0.9 };
  landmarks[23] = { x: 0.35, y: 0.75, visibility: 0.9 };
  landmarks[24] = { x: 0.65, y: 0.75, visibility: 0.9 };
  return landmarks;
}
test("aligns torso in actual image coordinates", () => {
  const geometry = torsoGeometry(points(), 500, 800);
  assert.equal(geometry.shoulderWidth, 200);
  assert.equal(geometry.torsoLength, 400);
  assert.equal(geometry.rotation, 0);
  assert.equal(geometry.outline.length, 4);
});
test("calculates a nonzero rotation when hips are displaced", () => {
  const landmarks = points();
  landmarks[23].x += 0.1;
  landmarks[24].x += 0.1;
  assert.ok(torsoGeometry(landmarks, 800, 500).rotation > 0);
});
test("rejects missing, hidden or off-image torso anchors", () => {
  assert.equal(torsoGeometry(undefined, 500, 500), null);
  const landmarks = points();
  landmarks[11].visibility = 0.2;
  assert.equal(torsoGeometry(landmarks, 500, 500), null);
  assert.equal(visiblePoint({ x: 1.2, y: 0.5, visibility: 1 }, 500, 500), null);
});
test("rejects invalid image dimensions and degenerate torso geometry", () => {
  assert.equal(torsoGeometry(points(), 0, 500), null);
  const landmarks = points();
  landmarks[11] = landmarks[12];
  assert.equal(torsoGeometry(landmarks, 500, 500), null);
});
