import assert from "node:assert/strict";
import test from "node:test";
import { requiredFiles, validateManifest } from "../setup-pose-assets.mjs";
const manifest = () => ({
  runtimeVersion: "0.10.21",
  runtimeSource: "https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.21.tgz",
  modelSource:
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
  files: { ...requiredFiles },
});
test("require exactly the pinned model and both SIMD and non-SIMD WASM pairs", () => {
  assert.doesNotThrow(() => validateManifest(manifest()));
  for (const file of Object.keys(requiredFiles)) {
    const incomplete = manifest();
    delete incomplete.files[file];
    assert.throws(() => validateManifest(incomplete));
    const changed = manifest();
    changed.files[file] = "a".repeat(64);
    assert.throws(() => validateManifest(changed));
  }
  const malicious = manifest();
  malicious.files["../unexpected"] = "a".repeat(64);
  assert.throws(() => validateManifest(malicious));
  assert.throws(() => validateManifest({ ...manifest(), runtimeSource: "https://example.test" }));
});
