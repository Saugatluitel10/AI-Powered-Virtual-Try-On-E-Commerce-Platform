import test from "node:test";
import assert from "node:assert/strict";
import { GARMENTS, garmentFor } from "../try-on/garments";
import {
  analysePose,
  DEFAULT_ADJUSTMENT,
  garmentTransform,
  type Landmark,
} from "../try-on/geometry";
import { imageDimensions, validDimensions } from "../try-on/image";
function landmarks(): Landmark[] {
  const points: Landmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.99,
  }));
  points[11] = { x: 0.35, y: 0.3, visibility: 0.99 };
  points[12] = { x: 0.65, y: 0.3, visibility: 0.98 };
  points[23] = { x: 0.4, y: 0.65, visibility: 0.97 };
  points[24] = { x: 0.6, y: 0.65, visibility: 0.96 };
  return points;
}
test("real image-pixel geometry, orientation and manual offsets", () => {
  const pose = analysePose(landmarks(), 800, 1000);
  assert.ok(pose);
  assert.ok(Math.abs(pose.shoulderWidth - 240) < 1e-6);
  assert.ok(Math.abs(pose.hipWidth - 160) < 1e-6);
  assert.equal(pose.torsoHeight, 350);
  for (const g of GARMENTS) {
    const fit = garmentTransform(pose, g, DEFAULT_ADJUSTMENT);
    assert.equal(fit.x, 400);
    assert.equal(fit.y, 300);
    assert.ok(Math.abs(fit.scaleX * 210 - 240) < 1e-6);
    assert.ok(Math.abs(fit.scaleY * 270 - 350) < 1e-6);
    assert.equal(fit.rotation, 0);
    const manual = garmentTransform(pose, g, { x: 0.5, y: -0.25, scale: 1.2, rotation: 15 });
    assert.ok(Math.abs(manual.x - 520) < 1e-6);
    assert.ok(Math.abs(manual.y - 240) < 1e-6);
    assert.ok(Math.abs(manual.rotation - Math.PI / 12) < 1e-6);
  }
  assert.equal(new Set(GARMENTS.map((g) => g.category)).size, 5);
  assert.equal(garmentFor("demo-33"), undefined);
});
test("reject incomplete, cropped, side-on and low-confidence torso", () => {
  assert.equal(analysePose([], 800, 1000), null);
  const a = landmarks();
  a[23].visibility = 0.1;
  assert.equal(analysePose(a, 800, 1000), null);
  const b = landmarks();
  b[24].y = 1.1;
  assert.equal(analysePose(b, 800, 1000), null);
  const d = landmarks();
  d[12].x = 0.351;
  assert.equal(analysePose(d, 800, 1000), null);
  const e = landmarks();
  e[11].x = NaN;
  assert.equal(analysePose(e, 800, 1000), null);
});
test("bounds and image headers reject untrusted input before decode", () => {
  assert.equal(validDimensions(200, 200), true);
  assert.equal(validDimensions(8192, 8192), false);
  assert.equal(validDimensions(199, 400), false);
  assert.equal(imageDimensions(new ArrayBuffer(64)), null);
  const webp = new Uint8Array(30);
  webp.set([82, 73, 70, 70], 0);
  webp.set([87, 69, 66, 80], 8);
  webp.set([86, 80, 56, 88], 12);
  webp[24] = 255;
  webp[27] = 255;
  assert.deepEqual(imageDimensions(webp.buffer), [256, 256]);
  webp[20] = 2;
  assert.equal(imageDimensions(webp.buffer), null);
});

test("alignment follows a leaning hip midpoint and rejects nonfinite confidence", () => {
  const pts = landmarks();
  pts[23].x += 0.1;
  pts[24].x += 0.1;
  const pose = analysePose(pts, 800, 1000);
  assert.ok(pose);
  const g = GARMENTS[0],
    trans = garmentTransform(pose, g, DEFAULT_ADJUSTMENT);
  const dx = trans.shear * 270 * trans.scaleY,
    dy = 270 * trans.scaleY;
  const mappedX = trans.x + dx * Math.cos(trans.rotation) - dy * Math.sin(trans.rotation);
  const mappedY = trans.y + dx * Math.sin(trans.rotation) + dy * Math.cos(trans.rotation);
  assert.ok(Math.abs(mappedX - pose.hipCenter.x) < 1e-6);
  assert.ok(Math.abs(mappedY - pose.hipCenter.y) < 1e-6);
  pts[11].visibility = NaN;
  assert.equal(analysePose(pts, 800, 1000), null);
  assert.equal(validDimensions(8192, 200), false);
});

test("every enabled catalogue garment has a real transparent asset and valid anchors", async () => {
  const { DEMO_PRODUCTS } = await import("../../data/demo-products");
  const { readFile } = await import("node:fs/promises");
  const sharp = (await import("sharp")).default;
  assert.deepEqual(
    DEMO_PRODUCTS.filter((p) => p.isTryonEnabled).map((p) => p.id),
    GARMENTS.map((g) => g.id),
  );
  for (const g of GARMENTS) {
    const svg = await readFile("public" + g.src);
    const m = await sharp(svg).metadata();
    assert.equal(m.format, "svg");
    assert.equal(m.hasAlpha, true);
    assert.ok(m.width && m.height);
    for (const pt of [...g.shoulders, ...g.hips])
      assert.ok(pt.x > 0 && pt.y > 0 && pt.x < m.width && pt.y < m.height);
    const { data, info } = await sharp(svg)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.equal(data[3], 0);
    const center =
      (Math.round((g.shoulders[0].x + g.shoulders[1].x) / 2) + 200 * info.width) * info.channels;
    assert.ok(data[center + 3] > 0);
  }
});
