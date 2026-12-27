// Real browser-engine checks, not desktop Safari or physical mobile device claims.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { firefox, webkit } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = new URL(process.env.SMOKE_URL || "http://127.0.0.1:3000");
for (const [name, engine, viewport] of [
  ["Firefox", firefox, { width: 1280, height: 900 }],
  ["WebKit", webkit, { width: 390, height: 844 }],
]) {
  const browser = await engine.launch();
  try {
    const context = await browser.newContext({ viewport, serviceWorkers: "block" });
    const remote = [];
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin === base.origin || ["data:", "blob:"].includes(url.protocol))
        return route.continue();
      remote.push(url.href);
      return route.abort();
    });
    const email = "compat-" + name.toLowerCase() + "@example.test";
    const registration = await context.request.post(new URL("/api/auth/register", base).href, {
      data: { email, name: "Compatibility Shopper", password: "TestPass123" },
    });
    assert.equal(registration.status(), 201);
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/shop/demo-2", base).href);
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await page.getByRole("button", { name: "Added to cart" }).waitFor();
    await page.getByRole("button", { name: "Cart with 1 items" }).click();
    await page.getByRole("dialog", { name: "Your cart" }).waitFor();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Your cart" }).waitFor({ state: "hidden" });
    await page.goto(new URL("/checkout", base).href);
    await page.getByLabel("Full name").fill("Compatibility Shopper");
    await page.getByLabel("Phone").fill("9800000000");
    await page.getByLabel("Street address").fill("Demo Street");
    await page.getByRole("button", { name: /Cash on Delivery Demo/i }).click();
    await page.getByRole("button", { name: "Confirm order", exact: true }).click();
    await page.getByRole("heading", { name: "Thank you for your order." }).waitFor();
    await page.getByRole("button", { name: "नेपाली", exact: true }).click();
    await page.getByRole("heading", { name: "तपाईंको अर्डरको लागि धन्यवाद।" }).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), "ne");
    const dimensions = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    assert.ok(dimensions[0] <= dimensions[1] + 2, name + " horizontal overflow");
    assert.deepEqual(remote, []);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: " +
        name +
        " " +
        viewport.width +
        "px catalogue, native keyboard dialog, COD, bilingual order confirmation and no external requests.",
    );
  } finally {
    await browser.close();
  }
}
