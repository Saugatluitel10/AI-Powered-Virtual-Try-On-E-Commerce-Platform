import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = new URL(process.env.SMOKE_URL || "http://127.0.0.1:3000");
const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  serviceWorkers: "block",
});
const page = await context.newPage();
page.setDefaultTimeout(30000);
const remote = [],
  errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await context.route("**/*", (route) => {
  const url = new URL(route.request().url());
  if (url.protocol.startsWith("http") && url.origin !== base.origin) {
    remote.push(url.href);
    return route.abort();
  }
  return route.continue();
});
const go = async (path) => assert.ok((await page.goto(new URL(path, base).href))?.ok());
try {
  await go("/signup");
  await page.getByLabel("Full name").fill("Phase Five Shopper");
  await page.getByLabel("Email").fill(`phase5-${crypto.randomUUID()}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill("TestPass123");
  await page.getByLabel("Confirm password").fill("TestPass123");
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await page.waitForURL("**/shop");
  await go("/profile");
  await page.getByLabel("Chest / bust (cm)").fill("96");
  await page.getByLabel("Waist (cm)").fill("83");
  await page.getByRole("button", { name: "Save measurements" }).click();
  await page.getByText("Measurements updated.").waitFor();
  await go("/shop/demo-2");
  await page.getByText("Suggested size: M", { exact: true }).waitFor();
  assert.equal(await page.getByLabel("Chest / bust (cm)").inputValue(), "96");
  await page.getByRole("button", { name: "Select suggested size" }).click();
  assert.equal(
    await page.getByRole("button", { name: "M", exact: true }).getAttribute("aria-pressed"),
    "true",
  );
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.getByRole("button", { name: "Added to cart", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Complete the Look" }).waitFor();
  await page.getByRole("link", { name: "Try On", exact: true }).first().click();
  await page.getByText("Suggested size: M", { exact: true }).waitFor();
  await page.getByRole("heading", { name: "Complete the Look" }).waitFor();
  await go("/stylist");
  await page.getByLabel("Catalogue section").selectOption("mens");
  await page.getByLabel("Occasion").selectOption("dashain");
  await page.getByLabel("Maximum budget (NPR)").fill("0");
  await page
    .getByText("No catalogue products match these preferences.", { exact: false })
    .waitFor();
  await page.getByRole("button", { name: "Reset preferences" }).click();
  await page.getByLabel("Occasion").selectOption("tihar");
  await page.getByText("Occasion match", { exact: false }).first().waitFor();
  assert.ok((await page.locator("main article").count()) > 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByLabel("Occasion").selectOption("wedding");
  await page.getByText("Occasion match", { exact: false }).first().waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  if (process.env.POSE_FIXTURE) {
    await page.locator("input[type=file]").setInputFiles(process.env.POSE_FIXTURE);
    await page.getByRole("button", { name: "Analyze & match" }).click();
    await page.getByText("Photo analysis", { exact: true }).waitFor();
  }
  await go("/profile");
  assert.equal(await page.getByLabel("Chest / bust (cm)").inputValue(), "96");
  await page.getByRole("button", { name: "Delete saved measurements" }).click();
  await page.getByText("Measurements updated.").waitFor();
  await page.reload();
  await page.getByLabel("Chest / bust (cm)").waitFor();
  assert.equal(await page.getByLabel("Chest / bust (cm)").inputValue(), "");
  assert.deepEqual(remote, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: Phase 5 profile, stock-aware size, cart, try-on, preference filters, festival matching, responsive layouts and deletion; no external requests.",
  );
} finally {
  await context.close();
  await browser.close();
}
