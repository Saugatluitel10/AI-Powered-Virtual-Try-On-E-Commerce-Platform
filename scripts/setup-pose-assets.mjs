import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const version = "0.10.21";
const runtimeUrl = `https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-${version}.tgz`;
const modelUrl = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const destination = fileURLToPath(new URL("../apps/web/public/pose-poc/assets", import.meta.url));
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function check(directory) {
  const manifest = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8"));
  if (manifest.runtimeVersion !== version || manifest.modelSource !== modelUrl) {
    throw new Error("Unexpected runtime or model version.");
  }
  const names = Object.keys(manifest.files);
  if (!names.includes("vision_bundle.mjs") || !names.includes("pose_landmarker_lite.task") ||
      !names.some((name) => name.startsWith("wasm/") && name.endsWith(".wasm")) ||
      !names.some((name) => name.startsWith("wasm/") && name.endsWith(".js"))) {
    throw new Error("Incomplete MediaPipe runtime or model.");
  }
  for (const [name, expected] of Object.entries(manifest.files)) {
    if (!/^(vision_bundle\.mjs|pose_landmarker_lite\.task|LICENSE(?:\.txt)?|wasm\/[\w.-]+)$/.test(name)) {
      throw new Error(`Unexpected asset path: ${name}`);
    }
    const bytes = await readFile(join(directory, name));
    if (!bytes.length || digest(bytes) !== expected) throw new Error(`Asset missing or changed: ${name}`);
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
    throw new Error("MediaPipe assets are missing or invalid. Run pnpm pose:setup once with internet access.");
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
      if (await stat(join(pkg, name)).catch(() => null)) await cp(join(pkg, name), join(target, name));
    }
    await writeFile(join(target, "pose_landmarker_lite.task"), model);
    const names = [
      ...(await readdir(target)).filter((name) => name !== "wasm"),
      ...(await readdir(join(target, "wasm"))).map((name) => `wasm/${name}`),
    ];
    const files = {};
    for (const name of names) files[name] = digest(await readFile(join(target, name)));
    await writeFile(join(target, "manifest.json"), JSON.stringify({ runtimeVersion: version, runtimeSource: runtimeUrl, modelSource: modelUrl, files }, null, 2) + "\n");
    await check(target);
    // Download and verify first, so a failed download does not remove existing assets.
    await rm(destination, { recursive: true, force: true });
    await rename(target, destination);
    console.log("MediaPipe assets installed. Open /pose-poc/index.html after starting the app.");
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

setup().catch((error) => {
  console.error(`Pose setup: ${error.message}`);
  if (error.cause) console.error(error.cause.message);
  process.exitCode = 1;
});
