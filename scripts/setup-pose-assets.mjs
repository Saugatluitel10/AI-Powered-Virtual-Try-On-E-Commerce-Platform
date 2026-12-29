import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const version = "0.10.21";
const runtimeUrl = `https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-${version}.tgz`;
const modelUrl =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const destination = fileURLToPath(new URL("../apps/web/public/pose-poc/assets", import.meta.url));
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Pinned hashes from the official 0.10.21 distribution and version-1 model.
export const requiredFiles = Object.freeze({
  "pose_landmarker_lite.task": "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a",
  "vision_bundle.mjs": "40f4123dfcd75cfa58add046919cc6f52fde66f009ff582997c09ba54c6ba27c",
  "wasm/vision_wasm_internal.js":
    "4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb",
  "wasm/vision_wasm_internal.wasm":
    "f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7",
  "wasm/vision_wasm_nosimd_internal.js":
    "927def7b465c51b86e4b3060f93646aca4e27121f4b8fc0483786e407ea9cf1f",
  "wasm/vision_wasm_nosimd_internal.wasm":
    "3821ea9b1f7fb8c549ef2a064ef5c85750bf375c545a49fd6eea0df44a95f1f4",
});

export function validateManifest(manifest) {
  if (
    manifest.runtimeVersion !== version ||
    manifest.runtimeSource !== runtimeUrl ||
    manifest.modelSource !== modelUrl ||
    !manifest.files ||
    typeof manifest.files !== "object"
  )
    throw new Error("Unexpected runtime or model version.");
  for (const [name, expected] of Object.entries(requiredFiles)) {
    if (manifest.files[name] !== expected)
      throw new Error(`Missing or unexpected pinned asset: ${name}`);
  }
  for (const [name, expected] of Object.entries(manifest.files)) {
    if (
      (!Object.hasOwn(requiredFiles, name) && !/^LICENSE(?:\.txt)?$/.test(name)) ||
      typeof expected !== "string" ||
      !/^[a-f0-9]{64}$/.test(expected)
    )
      throw new Error(`Unexpected asset path or digest: ${name}`);
  }
}
async function check(directory) {
  const manifest = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8"));
  validateManifest(manifest);
  for (const [name, expected] of Object.entries(manifest.files)) {
    const bytes = await readFile(join(directory, name));
    if (!bytes.length || digest(bytes) !== expected)
      throw new Error(`Asset missing or changed: ${name}`);
  }
}

async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

async function setup() {
  try {
    await check(destination);
    console.log("MediaPipe assets already installed and verified.");
    return;
  } catch {
    // Missing or invalid initial assets are repaired below.
  }
  if (process.argv.includes("--check")) {
    throw new Error(
      "MediaPipe assets are missing or invalid. Run pnpm pose:setup once with internet access.",
    );
  }

  const parent = dirname(destination);
  await mkdir(parent, { recursive: true });
  const scratch = await mkdtemp(join(parent, ".pose-setup-"));
  try {
    const [archive, model] = await Promise.all([download(runtimeUrl), download(modelUrl)]);
    if (model.length < 100_000) throw new Error("Model download appears incomplete.");
    const packagePath = join(scratch, "runtime.tgz");
    const target = join(scratch, "assets");
    const unpack = join(scratch, "unpack");
    await mkdir(target);
    await mkdir(unpack);
    await writeFile(packagePath, archive);
    execFileSync("tar", ["-xzf", packagePath, "-C", unpack]);
    const pkg = join(unpack, "package");
    const packageJson = JSON.parse(await readFile(join(pkg, "package.json"), "utf8"));
    if (packageJson.name !== "@mediapipe/tasks-vision" || packageJson.version !== version) {
      throw new Error("Downloaded runtime does not match the pinned package.");
    }

    await cp(join(pkg, "vision_bundle.mjs"), join(target, "vision_bundle.mjs"));
    await mkdir(join(target, "wasm"));
    for (const name of await readdir(join(pkg, "wasm"))) {
      if (/^[\w.-]+\.(?:js|wasm)$/.test(name)) {
        await cp(join(pkg, "wasm", name), join(target, "wasm", name));
      }
    }
    for (const name of ["LICENSE", "LICENSE.txt"]) {
      if (await stat(join(pkg, name)).catch(() => null))
        await cp(join(pkg, name), join(target, name));
    }
    await writeFile(join(target, "pose_landmarker_lite.task"), model);
    const names = [
      ...(await readdir(target)).filter((name) => name !== "wasm"),
      ...(await readdir(join(target, "wasm"))).map((name) => `wasm/${name}`),
    ];
    const files = {};
    for (const name of names) files[name] = digest(await readFile(join(target, name)));
    await writeFile(
      join(target, "manifest.json"),
      JSON.stringify(
        { runtimeVersion: version, runtimeSource: runtimeUrl, modelSource: modelUrl, files },
        null,
        2,
      ) + "\n",
    );
    await check(target);
    // Download and verify first, so a failed download does not remove existing assets.
    await rm(destination, { recursive: true, force: true });
    await rename(target, destination);
    console.log(
      "MediaPipe assets installed. Open /try-on or /pose-poc/index.html after starting the app.",
    );
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
  setup().catch((error) => {
    console.error(`Pose setup: ${error.message}`);
    if (error.cause) console.error(error.cause.message);
    process.exitCode = 1;
  });
