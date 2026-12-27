import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = new URL(process.env.SMOKE_URL || "http://127.0.0.1:3000");
const out = process.env.SCREENSHOT_DIR || "/tmp/prashna-phase2-screenshots";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
  ]) {
    const name = viewport.width >= 1024 ? "desktop" : viewport.width >= 768 ? "tablet" : "mobile";
    const context = await browser.newContext({
      viewport,
      serviceWorkers: "block",
      locale: "en-US",
    });
    const remote = [];
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin === base.origin || ["data:", "blob:"].includes(url.protocol))
        return route.continue();
      remote.push(url.href);
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const go = async (path) => {
      assert.ok((await page.goto(new URL(path, base).href))?.ok());
    };
    async function checkLayout(label) {
      await page.locator("main img").evaluateAll(async (images) => {
        await Promise.all(
          images
            .filter((img) => img.getClientRects().length > 0)
            .map((img) => {
              img.loading = "eager";
              return img.decode();
            }),
        );
      });
      const dimensions = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        viewport: document.documentElement.clientWidth,
      }));
      assert.ok(
        dimensions.scroll <= dimensions.viewport + 2,
        name + " overflow on " + label + ": " + JSON.stringify(dimensions),
      );
      await page.screenshot({
        path: join(out, name + "-" + label + ".png"),
        fullPage: true,
        animations: "disabled",
      });
    }
    await go("/login");
    await page.getByRole("heading", { name: "Sign in to prashna.clo" }).waitFor();
    await checkLayout("login");
    const email = `phase2-${name}-${Date.now()}@example.test`;
    const registration = await context.request.post(new URL("/api/auth/register", base).href, {
      data: { email, name: "Responsive Shopper", password: "DemoPass123" },
    });
    assert.equal(registration.status(), 201);
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("DemoPass123");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(base.href);
    await page.getByRole("heading", { name: /Rooted in Nepal/ }).waitFor();
    await page.locator("img[alt*='Newari courtyard']").evaluate((img) => img.decode());
    await checkLayout("home");
    if (viewport.width < 1024) {
      await page.getByRole("button", { name: "Toggle menu" }).click();
      await page
        .locator("#mobile-navigation")
        .getByRole("link", { name: "Traditional Nepali Wear" })
        .click();
    } else {
      await page.getByRole("link", { name: "Traditional wear", exact: true }).click();
    }
    await page.waitForURL("**/shop?collection=traditional");
    await page.getByRole("heading", { name: "Traditional Nepali Wear", exact: true }).waitFor();
    await page.getByRole("status").filter({ hasText: "4 products" }).waitFor();
    await page.getByRole("link", { name: "Ivory Daura Suruwal", exact: true }).waitFor();
    await checkLayout("collection");
    if (viewport.width < 1024)
      await page.getByRole("button", { name: "Filters", exact: true }).click();
    const filterContainer =
      viewport.width < 1024 ? page.locator("#mobile-filters") : page.locator("main aside");
    await filterContainer.getByLabel("Category").selectOption("accessories");
    await page.getByRole("status").filter({ hasText: "1 product" }).waitFor();
    await filterContainer.getByLabel("Category").selectOption("");
    if (viewport.width < 1024) await page.getByRole("button", { name: "Close filters" }).click();
    await page.getByRole("textbox", { name: "Search clothing" }).fill("nonexistent-xyz");
    await page.getByRole("heading", { name: "No pieces match those filters" }).waitFor();
    await page.getByRole("textbox", { name: "Search clothing" }).fill("Dhaka");
    await page.getByRole("status").filter({ hasText: "1 product" }).waitFor();
    await page.getByRole("link", { name: "Heritage Dhaka Topi", exact: true }).click();
    await page.getByRole("heading", { name: "Heritage Dhaka Topi", exact: true }).waitFor();
    await page
      .locator("main img")
      .first()
      .evaluate((img) => img.decode());
    await page.getByRole("heading", { name: "You may also like" }).waitFor();
    assert.ok(
      await page.getByRole("link", { name: "Ivory Daura Suruwal", exact: true }).isVisible(),
    );
    await checkLayout("product");
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await page.getByRole("button", { name: "Cart with 1 items" }).click();
    await page.getByRole("dialog", { name: "Your cart" }).waitFor();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await checkLayout("cart");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Your cart" }).waitFor({ state: "hidden" });
    await go("/checkout");
    await page.getByRole("heading", { name: "Checkout" }).waitFor();
    await checkLayout("checkout");
    await page.getByRole("button", { name: "नेपाली", exact: true }).click();
    await page.getByRole("heading", { name: "चेकआउट" }).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), "ne");
    await page.getByLabel("पूरा नाम").waitFor();
    await page.locator("#main-content").getByText("परम्परागत ढाका टोपी", { exact: true }).waitFor();
    await checkLayout("checkout-ne");
    await go("/shop?collection=traditional");
    await page.getByRole("heading", { name: "परम्परागत नेपाली पहिरन" }).waitFor();
    await page.getByRole("textbox", { name: "लुगा खोज्नुहोस्" }).fill("दौरा सुरुवाल");
    await page.getByRole("link", { name: "सेतो दौरा सुरुवाल", exact: true }).waitFor();
    await checkLayout("catalogue-ne");
    await page.getByRole("button", { name: "English", exact: true }).click();
    await page.getByRole("heading", { name: "Traditional Nepali Wear" }).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    if (name === "mobile") {
      await go("/signup");
      await page.getByRole("heading", { name: "Create your account" }).waitFor();
      await checkLayout("registration");
      await page.getByLabel("Full name").fill("Phase Two Shopper");
      await page.getByLabel("Email").fill("phase2@example.test");
      await page.getByLabel("Password", { exact: true }).fill("DemoPass123");
      await page.getByLabel("Confirm password").fill("DemoPass123");
      await page.getByRole("button", { name: "Create account", exact: true }).click();
      await page.waitForURL("**/shop");
    }
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(remote, []);
    console.log(
      "PASS:",
      name,
      viewport,
      "layout, collection search, cart keyboard dismissal, checkout, bilingual persistence and local-only assets.",
    );
    await context.close();
  }
} finally {
  await browser.close();
}
