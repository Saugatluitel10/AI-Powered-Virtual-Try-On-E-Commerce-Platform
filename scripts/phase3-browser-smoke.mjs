import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { unlink } from "node:fs/promises";
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base = new URL(process.env.SMOKE_URL || "http://127.0.0.1:3000");
const stateFile = process.env.PHASE3_STATE_FILE;
if (!stateFile) throw new Error("Set PHASE3_STATE_FILE to a private temporary file.");
const browser = await chromium.launch();
const context = await browser.newContext({
  serviceWorkers: "block",
  ...(process.argv.includes("--verify-restart") ? { storageState: stateFile } : {}),
});
const page = await context.newPage();
page.setDefaultTimeout(30_000);
const go = async (path) => assert.ok((await page.goto(new URL(path, base).href))?.ok());
try {
  if (process.argv.includes("--verify-restart")) {
    // Same cookie, new server process and browser context.
    const data = await context.request.get(new URL("/api/auth/session", base).href);
    assert.equal((await data.json()).user.email, "phase3-a@example.test");
    const cart = await context.request.get(new URL("/api/cart", base).href);
    assert.equal((await cart.json()).items[0].productId, "demo-2");
    const orders = await context.request.get(new URL("/api/orders", base).href);
    assert.equal((await orders.json()).orders.length, 1);
    await go("/profile");
    await page.getByRole("heading", { name: "Your profile" }).waitFor();
    assert.equal(await page.getByLabel("Full name").inputValue(), "Phase Three Edited");
    await unlink(stateFile);
    console.log(
      "PASS: session, profile, cart and orders persisted across actual Next.js server restart.",
    );
  } else {
    await go("/signup");
    await page.getByLabel("Full name").fill("Phase Three A");
    await page.getByLabel("Email").fill("phase3-a@example.test");
    await page.getByLabel("Password", { exact: true }).fill("TestPass123");
    await page.getByLabel("Confirm password").fill("TestPass123");
    await page.getByRole("button", { name: "Create account", exact: true }).click();
    await page.waitForURL("**/shop");
    await go("/profile");
    await page.getByLabel("Full name").fill("Phase Three Edited");
    await page.getByLabel("Phone").fill("9800000000");
    await page.getByLabel("Address").fill("Demo Address");
    await page.getByRole("button", { name: "Save profile" }).click();
    await page.getByText("Profile saved.").waitFor();
    await page.getByLabel("Current password").fill("TestPass123");
    await page.getByLabel("New password").fill("NewPass123");
    await page.getByRole("button", { name: "Change password", exact: true }).click();
    await page.getByText("Password changed. Other sessions signed out.").waitFor();
    await go("/shop/demo-1");
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await page.getByRole("button", { name: "Added to cart" }).waitFor();
    await go("/checkout");
    assert.equal(await page.getByLabel("Full name").inputValue(), "Phase Three Edited");
    await page.getByRole("button", { name: /Cash on Delivery Demo/i }).click();
    await page.getByRole("button", { name: "Confirm order", exact: true }).click();
    await page.getByRole("heading", { name: "Thank you for your order." }).waitFor();
    const order = (await (await context.request.get(new URL("/api/orders", base).href)).json())
      .orders[0];
    assert.equal(new URL(page.url()).searchParams.get("id"), order.id);
    await page.getByRole("link", { name: "Your orders", exact: true }).last().click();
    await page.getByRole("link", { name: "View order details" }).click();
    await page.getByRole("heading", { name: "Order details", exact: true }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get("id"), order.id);
    await page.getByText("Demo Address, Kathmandu", { exact: true }).waitFor();
    await go("/shop/demo-2");
    await page.getByRole("button", { name: "M", exact: true }).click();
    await page.getByRole("button", { name: "Add to cart", exact: true }).click();
    await page.getByRole("button", { name: "Added to cart" }).waitFor();
    // In the same account, a second tab changes the cart and the first tab catches up.
    const shoppingTab = await context.newPage();
    await shoppingTab.goto(new URL("/shop/demo-2", base).href);
    await shoppingTab.getByRole("button", { name: "M", exact: true }).click();
    await shoppingTab.getByRole("button", { name: "Add to cart", exact: true }).click();
    await shoppingTab.getByRole("button", { name: "Added to cart" }).waitFor();
    await page.getByRole("button", { name: "Cart with 2 items" }).waitFor();
    await shoppingTab.getByRole("button", { name: "Cart with 2 items" }).click();
    await shoppingTab.getByRole("button", { name: "Decrease quantity" }).click();
    await page.getByRole("button", { name: "Cart with 1 items" }).waitFor();
    await shoppingTab.close();
    // A checkout review in one tab keeps its original quote if another tab edits it.
    await go("/checkout");
    await page.getByRole("heading", { name: "Checkout", exact: true }).waitFor();
    await page.getByRole("button", { name: "Cart with 1 items" }).waitFor();
    const competing = await context.newPage();
    await competing.goto(new URL("/shop/demo-2", base).href);
    await competing.getByRole("button", { name: "M", exact: true }).click();
    await competing.getByRole("button", { name: "Add to cart", exact: true }).click();
    await competing.getByRole("button", { name: "Added to cart" }).waitFor();
    await page.getByRole("button", { name: /Cash on Delivery Demo/i }).click();
    await page.getByRole("button", { name: "Confirm order", exact: true }).click();
    await page.getByRole("alert").filter({ hasText: "Your cart or prices changed" }).waitFor();
    assert.equal(
      (await (await context.request.get(new URL("/api/orders", base).href)).json()).orders.length,
      1,
    );
    await competing.getByRole("button", { name: "Cart with 2 items" }).click();
    await competing.getByRole("button", { name: "Decrease quantity" }).click();
    await competing.getByRole("button", { name: "Cart with 1 items" }).waitFor();
    await competing.close();
    await context.storageState({ path: stateFile });
    // Register and use second customer in a separate browsing context.
    const second = await browser.newContext();
    const reg = await second.request.post(new URL("/api/auth/register", base).href, {
      data: { name: "Phase Three B", email: "phase3-b@example.test", password: "TestPass123" },
    });
    assert.equal(reg.status(), 201);
    assert.deepEqual(
      (await (await second.request.get(new URL("/api/cart", base).href)).json()).items,
      [],
    );
    assert.deepEqual(
      (await (await second.request.get(new URL("/api/orders", base).href)).json()).orders,
      [],
    );
    assert.equal(
      (await second.request.get(new URL("/api/orders?id=" + order.id, base).href)).status(),
      404,
    );
    assert.equal(
      (await second.request.get(new URL("/api/admin/summary", base).href)).status(),
      403,
    );
    const customerPage = await second.newPage();
    await customerPage.goto(new URL("/local-admin", base).href);
    await customerPage.getByRole("heading", { name: "Administrator access required" }).waitFor();
    await second.close();
    // Same browser storage and cookies: switching account in another tab must
    // invalidate private UI and stale account mutations.
    const shared = await browser.newContext();
    const sharedLogin = await shared.request.post(new URL("/api/auth/login", base).href, {
      data: { email: "phase3-a@example.test", password: "NewPass123" },
    });
    assert.equal(sharedLogin.status(), 200);
    const oldPage = await shared.newPage();
    await oldPage.goto(new URL("/profile", base).href);
    await oldPage.getByRole("heading", { name: "Your profile" }).waitFor();
    assert.equal(await oldPage.getByLabel("Full name").inputValue(), "Phase Three Edited");
    const oldAccount = (
      await (await shared.request.get(new URL("/api/auth/session", base).href)).json()
    ).user.id;
    const newPage = await shared.newPage();
    await newPage.goto(new URL("/login", base).href);
    // Login route permits account switching directly.
    await newPage.getByLabel("Email").fill("phase3-b@example.test");
    await newPage.getByLabel("Password").fill("TestPass123");
    await newPage.getByRole("button", { name: "Sign in", exact: true }).click();
    await newPage.waitForURL(base.href);
    await oldPage.getByLabel("Full name").waitFor();
    await oldPage.waitForFunction(() =>
      [...document.querySelectorAll("input")].some((i) => i.value === "Phase Three B"),
    );
    const stale = await shared.request.post(new URL("/api/cart", base).href, {
      headers: { "X-Prashna-Account": oldAccount },
      data: { action: "add", productId: "demo-1", size: "M", quantity: 1 },
    });
    assert.equal(stale.status(), 409);
    assert.deepEqual(
      (await (await shared.request.get(new URL("/api/cart", base).href)).json()).items,
      [],
    );
    await shared.close();
    const admin = await browser.newContext();
    const adminPage = await admin.newPage();
    await adminPage.goto(new URL("/login", base).href);
    await adminPage.getByLabel("Email").fill("admin@prashna.clo");
    await adminPage.getByLabel("Password").fill("Admin@123");
    await adminPage.getByRole("button", { name: "Sign in", exact: true }).click();
    await adminPage.waitForURL(base.href);
    await adminPage.goto(new URL("/local-admin", base).href);
    await adminPage.getByRole("heading", { name: "Local admin overview" }).waitFor();
    await adminPage.getByText("Stock units", { exact: true }).waitFor();
    await admin.close();
    console.log(
      "PASS: registration, profile edit, password rotation, local checkout, account isolation and administrator overview.",
    );
  }
} finally {
  await browser.close();
}
