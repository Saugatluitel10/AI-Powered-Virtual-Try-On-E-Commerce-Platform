import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { unlink } from "node:fs/promises";
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = new URL(process.env.SMOKE_URL || "http://127.0.0.1:3000");
const state = process.env.PHASE4_STATE_FILE,
  fixture = process.env.POSE_FIXTURE;
if (!state || !fixture) throw new Error("Set PHASE4_STATE_FILE and POSE_FIXTURE.");
const restart = process.argv.includes("--verify-restart");
const browser = await chromium.launch({
  headless: true,
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const context = await browser.newContext({
  serviceWorkers: "block",
  viewport: { width: 1280, height: 900 },
  acceptDownloads: true,
  permissions: ["camera"],
  ...(restart ? { storageState: state } : {}),
});
const blocked = [];
await context.route("**/*", (route) => {
  if (new URL(route.request().url()).origin === base.origin) return route.continue();
  blocked.push(route.request().url());
  return route.abort();
});
const page = await context.newPage();
page.setDefaultTimeout(45_000);
const url = (path) => new URL(path, base).href;
const req = (path) => context.request.get(url(path));
const go = async (path) => assert.ok((await page.goto(url(path)))?.ok());
const status = () => page.getByText(/Pose detected ·/);
const picture = () => page.locator("canvas").evaluate((canvas) => canvas.toDataURL());
try {
  if (restart) {
    await go("/try-on/history");
    await page.getByRole("heading", { name: "Try-on history" }).waitFor();
    const rows = (await (await req("/api/try-on")).json()).sessions;
    assert.equal(rows.length, 1);
    const result = await req("/api/try-on?id=" + rows[0].id);
    assert.equal(result.status(), 200);
    assert.equal(result.headers()["content-type"], "image/webp");
    assert.match(result.headers()["cache-control"], /no-store/);
    const another = await browser.newContext();
    const anonymous = await another.request.get(url("/api/try-on?id=" + rows[0].id));
    assert.equal(anonymous.status(), 401);
    const alien = await another.request.post(url("/api/auth/login"), {
      data: { email: "admin@prashna.clo", password: "Admin@123" },
    });
    assert.equal(alien.status(), 200);
    assert.equal((await another.request.get(url("/api/try-on?id=" + rows[0].id))).status(), 404);
    assert.equal((await another.request.delete(url("/api/try-on?id=" + rows[0].id))).status(), 404);
    await another.close();
    await page.getByRole("button", { name: "View", exact: true }).click();
    await page.getByAltText("Saved try-on result").waitFor();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download", exact: true }).click();
    assert.match((await download).suggestedFilename(), /\.webp$/);
    page.on("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByText("No saved previews yet.").waitFor();
    assert.equal((await req("/api/try-on?id=" + rows[0].id)).status(), 404);
    await unlink(state);
    console.log(
      "PASS: private result survives server restart; anonymous and other account denied; view, download and delete succeed.",
    );
  } else {
    // A new shopper entering via a product/deep link should return there after signup.
    await go("/try-on?product=demo-31");
    await page.waitForURL("**/login?next=*");
    await page.getByRole("link", { name: "Create an account", exact: true }).click();
    await page.waitForURL("**/signup?next=*");
    await page.getByLabel("Full name").fill("Phase Four Test");
    await page.getByLabel("Email").fill("phase4-test@example.test");
    await page.getByLabel("Password", { exact: true }).fill("TestPass123");
    await page.getByLabel("Confirm password").fill("TestPass123");
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await page.waitForURL("**/try-on?product=demo-31");
    await page.getByRole("heading", { name: "AI-assisted virtual fitting room" }).waitFor();
    assert.equal(await page.getByLabel("Choose garment").inputValue(), "demo-31");
    await go("/");
    await page.getByRole("link", { name: "Open virtual fitting room", exact: true }).waitFor();
    await go("/shop/demo-33");
    await page.getByRole("heading", { name: "Heritage Dhaka Topi" }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Try On", exact: true }).count(), 0);
    await go("/shop/demo-2");
    await page.getByRole("link", { name: "Try On", exact: true }).click();
    await page.getByRole("heading", { name: "AI-assisted virtual fitting room" }).waitFor();
    assert.equal(await page.getByLabel("Choose garment").inputValue(), "demo-2");
    assert.equal(
      await page.getByRole("button", { name: "Save preview locally" }).isDisabled(),
      true,
    );
    await page.getByLabel("Upload photo").setInputFiles({
      name: "bad.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("not a photograph"),
    });
    await page.getByText("Choose a valid JPG, PNG or WebP still photo.").waitFor();
    // Missing model reports a recoverable setup error and never creates a result.
    await page.route("**/pose-poc/assets/vision_bundle.mjs", (route) => route.abort());
    await page.getByLabel("Upload photo").setInputFiles(fixture);
    await page.getByText(/Local pose model unavailable/).waitFor();
    assert.equal(
      await page.getByRole("button", { name: "Save preview locally" }).isDisabled(),
      true,
    );
    await page.unroute("**/pose-poc/assets/vision_bundle.mjs");
    await page.reload();
    await page.getByRole("heading", { name: "AI-assisted virtual fitting room" }).waitFor();
    await page.getByRole("button", { name: "Open camera" }).click();
    await page.getByRole("button", { name: "Capture photo" }).waitFor();
    await page.waitForFunction(
      () =>
        !Array.from(document.querySelectorAll("button")).find(
          (b) => b.textContent === "Capture photo",
        )?.disabled,
    );
    // Capture invokes the real photo-validation/pose path, even though CI's synthetic
    // camera stream contains no person. Never substitute fabricated landmarks.
    await page.getByRole("button", { name: "Capture photo" }).click();
    await page
      .getByText(
        /No reliable frontal torso|More than one person|too dark|could not be decoded|Local pose model unavailable/,
      )
      .waitFor({ timeout: 90_000 });
    await page.getByLabel("Upload photo").setInputFiles(fixture);
    await status().waitFor({ timeout: 120_000 });
    // A new camera attempt must not expose a stale photo/result.
    await page.getByRole("button", { name: "Open camera" }).click();
    await page.getByRole("button", { name: "Cancel camera" }).waitFor();
    assert.equal(await page.locator("canvas").count(), 0);
    assert.equal(
      await page.getByRole("button", { name: "Save preview locally" }).isDisabled(),
      true,
    );
    await page.getByRole("button", { name: "Cancel camera" }).click();
    await page.getByLabel("Upload photo").setInputFiles(fixture);
    await status().waitFor({ timeout: 120_000 });
    const after = await picture();
    // Locale change retains the actual image, alignment, and chosen product.
    await page.getByRole("button", { name: "नेपाली", exact: true }).click();
    await page.getByRole("heading", { name: "एआई भर्चुअल फिटिङ रुम" }).waitFor();
    assert.equal(await picture(), after);
    await page.getByRole("button", { name: "English", exact: true }).click();
    await page.getByRole("heading", { name: "AI-assisted virtual fitting room" }).waitFor();
    assert.equal(await page.getByLabel("Choose garment").inputValue(), "demo-2");
    await page.getByRole("button", { name: "Before", exact: true }).click();
    await page.waitForFunction(
      (previous) => document.querySelector("canvas")?.toDataURL() !== previous,
      after,
    );
    const before = await picture();
    assert.notEqual(after, before);
    await page.getByRole("button", { name: "Landmarks", exact: true }).click();
    await page.waitForFunction(
      (previous) => document.querySelector("canvas")?.toDataURL() !== previous,
      before,
    );
    await page.getByText(/Shoulder: \d+ px/).waitFor();
    await page.getByRole("button", { name: "After", exact: true }).click();
    // Each selection loads an actual transparent asset and changes the pixels.
    let previous = await picture();
    await page.route("**/try-on/demo-6.svg", (route) => route.abort());
    await page.getByLabel("Choose garment").selectOption("demo-6");
    await page.getByText(/Garment asset could not load/).waitFor();
    assert.equal(
      await page.getByRole("button", { name: "Save preview locally" }).isDisabled(),
      true,
    );
    await page.unroute("**/try-on/demo-6.svg");
    await page.getByRole("button", { name: "Retry", exact: true }).click();
    await status().waitFor();
    assert.notEqual(await picture(), previous);
    previous = await picture();
    for (const id of ["demo-14", "demo-15", "demo-31", "demo-34"]) {
      await page.getByLabel("Choose garment").selectOption(id);
      await page.waitForFunction((old) => {
        const canvas = document.querySelector("canvas");
        return canvas && canvas.toDataURL() !== old;
      }, previous);
      previous = await picture();
    }
    await page.getByLabel("Scale", { exact: true }).press("End");
    await page.waitForFunction(
      (old) => document.querySelector("canvas")?.toDataURL() !== old,
      previous,
    );
    await page.getByRole("button", { name: "Reset alignment" }).click();
    await page.getByRole("button", { name: "Before", exact: true }).click();
    await page.waitForFunction(
      (expected) => document.querySelector("canvas")?.toDataURL() === expected,
      before,
    );
    // Export from Before must intentionally produce the clean After composite.
    assert.ok(await page.getByText(/Save and Download always export the After view/).isVisible());
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download result" }).click();
    assert.match((await download).suggestedFilename(), /\.(webp|png)$/);
    await page.getByRole("button", { name: "Save preview locally" }).click();
    await page.getByText("Preview saved to your history.").waitFor();
    const savedRows = (await (await req("/api/try-on")).json()).sessions;
    assert.equal(savedRows.length, 1);
    assert.equal(savedRows[0].productId, "demo-34");
    const invalid = await context.request.post(url("/api/try-on?productId=demo-2"), {
      data: Buffer.from("bad"),
      headers: { "Content-Type": "image/webp" },
    });
    assert.equal(invalid.status(), 415);
    assert.equal(
      (
        await context.request.get(url("/api/try-on"), {
          headers: { "X-Prashna-Account": "different-account" },
        })
      ).status(),
      409,
    );
    const unsupported = await context.request.post(url("/api/try-on?productId=demo-33"), {
      data: Buffer.from("bad"),
    });
    assert.equal(unsupported.status(), 400);
    for (const licensed of [process.env.POSE_FIXTURE_2, process.env.POSE_FIXTURE_3].filter(
      Boolean,
    )) {
      await page.getByLabel("Upload photo").setInputFiles(licensed);
      await Promise.race([
        status().waitFor({ timeout: 120_000 }),
        page
          .getByText(/No reliable frontal torso|More than one person|too dark/)
          .waitFor({ timeout: 120_000 }),
      ]);
      if (await status().isVisible()) console.log("PASS: licensed photograph detected locally.");
      else {
        const message = await page
          .getByText(/No reliable frontal torso|More than one person|too dark/)
          .innerText();
        assert.match(message, /No reliable frontal torso|More than one person|too dark/);
        console.log("PASS: second licensed photograph processed with explicit rejection:", message);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("heading", { name: "AI-assisted virtual fitting room" }).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
    await page.getByRole("button", { name: "Clear photo" }).click();
    assert.equal(await page.locator("canvas").count(), 0);
    await context.storageState({ path: state });
    console.log(
      "PASS: actual local inference, all six illustrations, analysis/comparison, manual scale, camera capture, validation, save and mobile layout.",
    );
  }
  assert.deepEqual(blocked, [], "Unexpected external browser request");
} finally {
  await browser.close();
}
