import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { analyzePixelSample, validatePhotoFile } from "@/lib/style-matching";

function pixels(red: number, green: number, blue: number, alpha = 255) {
  const data = new Uint8ClampedArray(64);
  for (let index = 0; index < data.length; index += 16) {
    data[index] = red;
    data[index + 1] = green;
    data[index + 2] = blue;
    data[index + 3] = alpha;
  }
  return { data };
}

describe("local image analysis", () => {
  test("detects broad colour and tone characteristics", () => {
    assert.deepEqual(analyzePixelSample(pixels(245, 245, 245)), { color: "white", tone: "light" });
    assert.deepEqual(analyzePixelSample(pixels(20, 20, 20)), { color: "black", tone: "deep" });
    assert.deepEqual(analyzePixelSample(pixels(30, 60, 180)), { color: "blue", tone: "balanced" });
  });

  test("rejects images without visible pixels", () => {
    assert.throws(() => analyzePixelSample(pixels(0, 0, 0, 0)), /No visible pixels/);
  });

  test("validates supported file types and the local upload size limit", () => {
    assert.equal(validatePhotoFile({ type: "image/jpeg", size: 2_000_000 }), null);
    assert.equal(
      validatePhotoFile({ type: "text/plain", size: 100 }),
      "Choose a JPG, PNG, or WebP image.",
    );
    assert.equal(
      validatePhotoFile({ type: "image/png", size: 7 * 1024 * 1024 }),
      "That image is over 6 MB. Choose a smaller photo.",
    );
  });
});
