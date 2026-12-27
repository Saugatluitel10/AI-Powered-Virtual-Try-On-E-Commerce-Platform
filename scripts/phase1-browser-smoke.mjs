import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const modulePath = process.env.PLAYWRIGHT_MODULE;
const fixture = process.env.POSE_FIXTURE;
if (!modulePath || !fixture)
  throw new Error(
    "Set PLAYWRIGHT_MODULE and POSE_FIXTURE to the local Playwright module and pose test photograph.",
  );
const { chromium } = await import(pathToFileURL(modulePath).href);
const base = new URL(process.env.SMOKE_URL || "http://127.0.0.1:3000");
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ serviceWorkers: "block" });
const blockedRequests = [];
await context.route("**/*", async (route) => {
  if (new URL(route.request().url()).origin === base.origin) return route.continue();
  blockedRequests.push(route.request().url());
  return route.abort();
});
const page = await context.newPage();
page.setDefaultTimeout(30_000);
page.on("pageerror", (error) => console.error("Browser page error:", error.message));
const go = async (path) => {
  const response = await page.goto(new URL(path, base).href);
  assert.ok(response?.ok(), `Failed to open ${path}: ${response?.status()}`);
};

try {
  await go("/login");
  await page.getByLabel("Email").fill("demo@prashna.clo");
  await page.getByLabel("Password").fill("Demo@123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(base.href);
  await go("/shop/demo-1");
  await page.getByRole("heading", { name: "Navy Check Three-Piece Suit" }).waitFor();
  await page.getByRole("button", { name: "M", exact: true }).click();
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.getByRole("button", { name: "Added to cart" }).waitFor();
  await go("/checkout");
  await page.getByLabel("Full name").fill("Demo Shopper");
  await page.getByLabel("Phone").fill("9800000000");
  await page.getByLabel("Street address").fill("Demo Street");
  await page.getByLabel("City").fill("Kathmandu");
  await page.getByText("All online payments are simulations. No money is processed.").waitFor();
  await page.getByRole("button", { name: /eSewa Demo wallet payment/i }).click();
  await page.getByRole("button", { name: "Continue with eSewa" }).click();
  await page.getByRole("button", { name: "Continue to Demo Payment" }).click();
  await page.waitForURL("**/checkout/confirmation?id=*");
  await page.getByRole("heading", { name: "Thank you for your order." }).waitFor();
  await page.getByText("Demo payment only. No real transaction was processed.").waitFor();
  await page.getByText("Navy Check Three-Piece Suit").waitFor();
  await go("/orders");
  await page.getByText("eSewa · Demo paid").waitFor();
  await go("/checkout");
  await page.getByRole("heading", { name: "Your cart is empty" }).waitFor();
  console.log(
    "PASS: login, catalogue, cart, simulated eSewa, confirmation, order history, cleared cart.",
  );

  await go("/pose-poc/index.html");
  await page.locator("#photo").setInputFiles(fixture);
  await page.getByText("Photo ready. Select Detect pose.").waitFor();
  await page.locator("#detect").click();
  await page.getByText(/Pose detected locally\./).waitFor({ timeout: 90_000 });
  const landmarkCount = await page.locator("#landmarks").innerText();
  assert.match(landmarkCount, /^\d+ visible \/ 33 detected$/);
  assert.ok(Number.parseInt(landmarkCount) >= 4);
  assert.ok(Number.parseInt(await page.locator("#shoulder").innerText()) > 0);
  assert.ok(Number.parseInt(await page.locator("#length").innerText()) > 0);
  assert.ok(await page.locator("#preview").isVisible());
  assert.ok(await page.locator("#metrics").isVisible());
  console.log(
    `PASS: actual local MediaPipe inference — ${landmarkCount}; ${await page.locator("#duration").innerText()}.`,
  );

  const blank = await page.evaluate(() => {
    const image = document.createElement("canvas");
    image.width = image.height = 512;
    const ctx = image.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 512, 512);
    return image.toDataURL("image/png").split(",")[1];
  });
  await page
    .locator("#photo")
    .setInputFiles({
      name: "blank.png",
      mimeType: "image/png",
      buffer: Buffer.from(blank, "base64"),
    });
  await page.getByText("Photo ready. Select Detect pose.").waitFor();
  await page.locator("#detect").click();
  await page.getByText(/A usable torso was not detected/).waitFor({ timeout: 90_000 });
  assert.equal(await page.locator("#metrics").isVisible(), false);
  console.log(
    "PASS: real model rejects blank image; external network requests were blocked throughout.",
  );
} catch (error) {
  console.error("Last page:", page.url());
  console.error(
    "Visible page text:",
    (
      await page
        .locator("body")
        .innerText()
        .catch(() => "")
    ).slice(0, 2000),
  );
  throw error;
} finally {
  console.log(`Blocked non-local browser requests: ${blockedRequests.length}`);
  await browser.close();
}
