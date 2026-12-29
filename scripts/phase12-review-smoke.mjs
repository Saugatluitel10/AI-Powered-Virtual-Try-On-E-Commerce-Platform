import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = new URL(process.env.SMOKE_URL || "http://127.0.0.1:3000");
const browser = await chromium.launch({
  headless: true,
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const context = await browser.newContext({ permissions: ["camera"], serviceWorkers: "block" });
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
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const go = async (path) => assert.ok((await page.goto(new URL(path, base).href))?.ok());
try {
  await go("/login");
  await page.getByLabel("Email").fill("demo@prashna.clo");
  await page.getByLabel("Password").fill("Demo@123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(base.href);
  await go("/shop");
  await page.getByRole("textbox", { name: "Search clothing" }).fill("Navy Check Three-Piece Suit");
  await page.getByRole("link", { name: "Choose size for Navy Check Three-Piece Suit" }).click();
  await page.waitForURL("**/shop/demo-1");
  for (const [id, label] of [
    ["fonepay", "Fonepay"],
    ["khalti", "Khalti"],
    ["card", "Credit or Debit Card"],
    ["cod", "Cash on Delivery"],
  ]) {
    await go("/shop/demo-1");
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await page.getByRole("button", { name: "Added to cart" }).waitFor();
    await go("/checkout");
    await page.getByLabel("Full name").fill("Demo Shopper");
    await page.getByLabel("Phone").fill("९८००००००००");
    await page.getByLabel("Street address").fill("Demo Street");
    await page.getByLabel("City").fill("Lalitpur");
    const method = page
      .locator("button[aria-pressed]")
      .filter({ hasText: new RegExp("^" + label) });
    await method.click();
    if (id === "khalti") {
      await page.getByRole("button", { name: "नेपाली", exact: true }).click();
      await page.getByRole("heading", { name: "चेकआउट" }).waitFor();
      assert.equal(await page.getByLabel("पूरा नाम").inputValue(), "Demo Shopper");
      assert.equal(await page.getByLabel("फोन").inputValue(), "९८००००००००");
      assert.equal(await page.getByLabel("सहर").inputValue(), "Lalitpur");
      assert.equal(await method.getAttribute("aria-pressed"), "true");
      await page.getByRole("button", { name: "English", exact: true }).click();
      await page.getByRole("heading", { name: "Checkout" }).waitFor();
    }
    await page
      .getByRole("button", {
        name: id === "cod" ? "Confirm order" : "Continue with " + label,
        exact: true,
      })
      .click();
    if (id !== "cod") {
      const dialog = page.getByRole("dialog");
      if (id === "card") {
        await dialog.getByLabel("Cardholder name").fill("Demo Shopper");
        await dialog.getByLabel("Card number").fill("abcdefghijklmnop");
        await dialog.getByLabel("Expiry").fill("00/30");
        await dialog.getByLabel("CVV").fill("123");
        await dialog.getByRole("button", { name: "Continue to Demo Payment" }).click();
        await dialog.getByRole("alert").waitFor();
        await dialog.getByLabel("Card number").fill("4242 4242 4242 4242");
        await dialog.getByLabel("Expiry").fill("12/30");
      }
      await dialog.getByRole("button", { name: "Continue to Demo Payment" }).click();
    }
    await page.waitForURL("**/checkout/confirmation?id=*");
    await page.getByRole("heading", { name: "Thank you for your order." }).waitFor();
    const order = await page.evaluate(
      async () => (await (await fetch("/api/orders")).json()).orders[0],
    );
    assert.equal(order.paymentMethod, id);
    assert.equal(order.paymentStatus, id === "cod" ? "Payment on delivery" : "Demo paid");
    assert.equal(order.customer.phone, "9800000000");
    assert.equal(order.items.length, 1);
    assert.equal(order.items[0].size, "M");
    assert.ok(!JSON.stringify(order).includes("4242424242424242"));
    assert.ok(!JSON.stringify(order).includes("4242 4242 4242 4242"));
    assert.equal("card" in order, false);
    await go("/checkout");
    await page.getByRole("heading", { name: "Your cart is empty" }).waitFor();
    console.log("PASS: " + label + " demo order and cleared cart.");
  }
  await go("/orders");
  for (const label of ["Fonepay", "Khalti", "Credit or Debit Card", "Cash on Delivery"]) {
    await page.getByText(new RegExp(label + " · ")).waitFor();
  }
  await go("/stylist");
  await page.locator("input[type=file]").setInputFiles({
    name: "invalid.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an image"),
  });
  await page.getByRole("alert").filter({ hasText: "Choose a JPG, PNG, or WebP image." }).waitFor();
  await page.locator("input[type=file]").setInputFiles(process.env.POSE_FIXTURE);
  await page.getByAltText("Selected for style analysis").waitFor();
  await page.getByLabel("Catalogue section").selectOption("mens");
  await page.getByRole("button", { name: "Analyze & match" }).click();
  await page.getByRole("heading", { name: "Matched from the local catalogue" }).waitFor();
  assert.ok((await page.locator("main article").count()) > 0);
  await page.locator("input[type=file]").setInputFiles({
    name: "corrupt.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("not a still photo"),
  });
  await page.getByRole("alert").filter({ hasText: "Choose a valid still photo" }).waitFor();
  assert.equal(await page.getByAltText("Selected for style analysis").count(), 0);
  assert.equal(
    await page.getByRole("heading", { name: "Matched from the local catalogue" }).count(),
    0,
  );
  await page.getByRole("button", { name: "Use camera" }).click();
  await page.getByRole("button", { name: "Capture photo" }).click();
  await page.getByAltText("Selected for style analysis").waitFor();
  await page.getByRole("button", { name: "Analyze & match" }).click();
  await page.getByRole("heading", { name: "Matched from the local catalogue" }).waitFor();
  assert.deepEqual(remote, []);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: local upload, invalid file rejection, simulated camera capture, analysis, language-switch checkout state and no external requests.",
  );
} catch (error) {
  console.error(
    "Last page:",
    page.url(),
    (
      await page
        .locator("body")
        .innerText()
        .catch(() => "")
    ).slice(0, 2500),
  );
  throw error;
} finally {
  await browser.close();
}
